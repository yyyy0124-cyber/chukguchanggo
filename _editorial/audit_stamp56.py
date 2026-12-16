"""Persist the source of an audit without creating commits for every tick."""
from datetime import datetime

def snapshot(report, old, trigger):
    now = datetime.fromisoformat(report['at'])
    def elapsed(stamp):
        try:
            minutes = (now - datetime.fromisoformat(stamp)).total_seconds() / 60
            return minutes if minutes >= 0 else float('inf')
        except (ValueError, TypeError):
            return float('inf')
    scheduled = old.get('scheduledAt')
    first_or_due = trigger == 'schedule' and elapsed(scheduled) >= 360
    changed = any(value != old.get(key) for key, value in report.items() if key != 'at')
    # Backup audits are only invoked for a changed live match snapshot.
    if trigger not in ('backup','standby') and not changed and not first_or_due and elapsed(old.get('at')) < 360 and 'trigger' in old:
        return None
    result = dict(report, trigger=trigger if trigger in ('schedule','push','workflow_dispatch','backup','standby') else 'other')
    if trigger == 'schedule':
        result['scheduledAt'] = report['at']
    elif elapsed(scheduled) != float('inf'):
        result['scheduledAt'] = scheduled
    return result
