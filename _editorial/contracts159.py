"""Resolve club registration separately from historical match attribution."""
from datetime import date
import json
from pathlib import Path
import re

# Official club decisions supersede a stale primaryTeam. A later renewal or a
# dated move can supersede that decision, but a routine profile refresh cannot.
DECISIONS = json.loads(Path(__file__).with_name('contracts159.json').read_text(encoding='utf8'))


def day(value):
    try:
        return date.fromisoformat(str(value)[:10]).isoformat()
    except ValueError:
        return ''


def evidence(pid, data, previous, today):
    """Only consume records for the exact player and club currently reported."""
    team = data.get('primaryTeam') or {}
    if str(data.get('id')) != pid:
        raise ValueError('Unexpected player identity')
    tid = str(team.get('teamId') or '')
    if not re.fullmatch('[1-9][0-9]*', tid):
        raise ValueError('No verified team ID')
    old = previous or {}
    info = {}
    same = old.get('team') == tid
    until = day((data.get('contractEnd') or {}).get('utcTime'))
    if until or same and old.get('contractEnd'):
        info['contractEnd'] = until or old['contractEnd']
    entries = (((data.get('careerHistory') or {}).get('careerItems') or {}).get('senior') or {}).get('teamEntries') or []
    current = [e for e in entries if str(e.get('participantId')) == pid and str(e.get('teamId')) == tid
               and not e.get('hasUncertainData') and e.get('active') and day(e.get('startDate')) <= today]
    if team.get('onLoan') or (same and team.get('onLoan') is None and old.get('loan')):
        ends = {day(e.get('endDate')) for e in current} - {''}
        if len(ends) == 1:
            info['loanEnd'] = ends.pop()
        elif same and old.get('loanEnd'):
            info['loanEnd'] = old['loanEnd']
    # Do not infer a move from a different primaryTeam alone. An actual
    # transfer or return from loan must have taken effect by the collection day.
    moves = [(day(t.get('transferDate')), str(t.get('fromClubId')), 'loan' if t.get('onLoan') else 'transfer')
             for t in data.get('transfers') or [] if str(t.get('toClubId')) == tid]
    for e in current:
        if (e.get('transferType') or {}).get('localizationKey') == 'transfer_type_back_from_loan':
            start = day(e.get('startDate'))
            for loan in entries:
                if (str(loan.get('participantId')) == pid and day(loan.get('endDate')) and start
                    and (date.fromisoformat(start)-date.fromisoformat(day(loan['endDate']))).days in (0, 1)):
                    moves.append((start, str(loan.get('teamId')), 'return'))
    moves = [m for m in moves if m[0] and m[0] <= today and m[1].isdigit() and m[1] != tid]
    if moves:
        start, origin, kind = max(moves)
        info.update(since=start, origin=origin, kind=kind)
    name = team.get('teamName')
    if isinstance(name, str) and 0 < len(name) <= 90 and not re.search(r'[<>\x00-\x1f]', name):
        info['name'] = name
    return info


def resolve(pid, original, raw, today, previous=None):
    """Return public state. Keep the last confirmed club separately on hold."""
    old = previous or {}
    tid = str(raw.get('team') or original)
    decision = DECISIONS.get(pid, {})
    if decision.get('clubId') != tid or decision.get('reviewed', '') > today:
        decision = {}
    contract = raw.get('contractEnd', '')
    loan = raw.get('loanEnd', '') if raw.get('loan') else ''
    until = min(filter(None, (contract, loan)), default='')
    info = {'status': 'active', 'clubId': tid, 'loan': bool(raw.get('loan'))}
    if until:
        info['until'] = until
    def hold(status, label):
        state = dict(status=status, previousClubId=original, label=label)
        if old.get('since') and old.get('clubId', old.get('previousClubId')) == original:
            state['since'] = old['since']
        return state
    if raw.get('unattached'):
        if decision:
            return dict(hold('out_of_contract', decision['label']), source=decision['source'])
        return hold('pending', '소속팀 확인 중')
    if tid != original:
        if (raw.get('origin') != original or not raw.get('name') or not day(raw.get('since'))
                or not old.get('since', '') < raw['since'] <= today
                or raw['since'] < DECISIONS.get(pid, {}).get('reviewed', '')):
            return hold('pending', '소속팀 확인 중')
        info.update(since=raw['since'], kind=raw.get('kind', 'transfer'))
    elif old.get('since') and old.get('kind'):
        info.update(since=old['since'], kind=old.get('kind', 'transfer'))
    if decision and contract <= decision['contractEnd']:
        return dict(hold('out_of_contract', decision['label']), source=decision['source'])
    if until and until < today:
        if until == loan:
            return hold('pending', '임대 종료 · 소속팀 확인 중')
        return hold('out_of_contract', '계약 만료')
    if tid == original and (decision or (old.get('status') == 'out_of_contract' and contract >= today)):
        info['kind'] = 'renewal'
    elif tid == original and old.get('kind') == 'renewal':
        info['kind'] = 'renewal'
    return info


def eligible(raw, tid, today):
    return (raw.get('team', tid) == tid and raw.get('status', 'active') == 'active'
            and (raw.get('until') or '9999-12-31') >= today)
