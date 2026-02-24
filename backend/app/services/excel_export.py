import tempfile

from openpyxl import Workbook


def export_schedules_to_excel(events: list) -> str:
    wb = Workbook()
    ws = wb.active
    ws.title = "스케줄"

    headers = ["제목", "유형", "시작일", "종료일", "상태", "담당자", "색상"]
    ws.append(headers)

    for ev in events:
        ws.append([
            ev.title,
            ev.event_type,
            ev.start_date,
            ev.end_date,
            ev.status,
            ev.assignee.display_name if ev.assignee else "",
            ev.color,
        ])

    for col in ws.columns:
        max_len = 0
        for cell in col:
            try:
                if cell.value:
                    max_len = max(max_len, len(str(cell.value)))
            except Exception:
                pass
        ws.column_dimensions[col[0].column_letter].width = max_len + 2

    tmp = tempfile.NamedTemporaryFile(
        suffix=".xlsx", delete=False, dir=tempfile.gettempdir()
    )
    wb.save(tmp.name)
    tmp.close()
    return tmp.name
