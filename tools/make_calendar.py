#!/usr/bin/env python3
"""Build the calendar reminder files in calendar/.

Run from the repo root:  python3 tools/make_calendar.py
Edit EVENTS below if a date changes, re-run, and commit the files it writes.
Each event becomes calendar/<id>.ics, and calendar/all.ics holds every event.
It also prints the Google Calendar links used on the page.
"""
from datetime import date, timedelta
from pathlib import Path
from urllib.parse import urlencode

SITE = "https://antarctica28.netlify.app/"

# id, title, first day, last day (inclusive), description, reminders (days before)
EVENTS = [
    ("quote", "Antarctica trip: HX sale ends - request the written quote",
     date(2026, 12, 2), date(2026, 12, 2),
     "HX's Black Friday prices end today. Ask HX for the written four-person quote, a named cabin with a sofa bed, the Buenos Aires hotel night and the Vikand promise in the booking terms.",
     [1]),
    ("fares", "Antarctica trip: recheck flights to Buenos Aires",
     date(2027, 4, 1), date(2027, 4, 1),
     "March 2028 flight schedules open around now. Planning bracket: $1,320-$1,630 per confirmed seat.",
     [0]),
    ("vikand", "Antarctica trip: Vikand medical screening portal opens",
     date(2027, 11, 17), date(2027, 11, 17),
     "Everyone's medical screening form can now be completed - via your own doctor (free) or a Vikand video visit (EUR 165). Deadline: Thu 3 Feb 2028.",
     [1]),
    ("balance", "Antarctica trip: HX balance due (remaining 85%)",
     date(2027, 12, 17), date(2027, 12, 17),
     "The rest of the HX fare is due. After today the cancellation charge steps up from 15% to 50%.",
     [7, 1]),
    ("form", "Antarctica trip: medical screening form deadline",
     date(2028, 2, 3), date(2028, 2, 3),
     "Last day to submit the Vikand medical screening form (6 weeks before sailing).",
     [14, 3]),
    ("trip", "Antarctica trip: HX Highlights of Antarctica",
     date(2028, 3, 16), date(2028, 3, 27),
     "Buenos Aires 16 Mar, board MS Fridtjof Nansen in Ushuaia 17 Mar, back in Ushuaia 27 Mar. Fly home 28 Mar.",
     [30, 7]),
]


def esc(text):
    return text.replace("\\", "\\\\").replace(";", "\\;").replace(",", "\\,").replace("\n", "\\n")


def fold(line):
    """Fold long lines at 74 bytes as the iCalendar spec requires."""
    out, raw = [], line.encode("utf-8")
    while len(raw) > 74:
        cut = 74
        while (raw[cut] & 0xC0) == 0x80:  # don't split a UTF-8 character
            cut -= 1
        out.append(raw[:cut].decode("utf-8"))
        raw = b" " + raw[cut:]
    out.append(raw.decode("utf-8"))
    return "\r\n".join(out)


def vevent(ev):
    eid, title, start, end, desc, alarms = ev
    lines = [
        "BEGIN:VEVENT",
        f"UID:antarctica28-{eid}@antarctica28.netlify.app",
        "DTSTAMP:20261128T120000Z",
        f"DTSTART;VALUE=DATE:{start:%Y%m%d}",
        f"DTEND;VALUE=DATE:{end + timedelta(days=1):%Y%m%d}",
        f"SUMMARY:{esc(title)}",
        f"DESCRIPTION:{esc(desc + ' Details: ' + SITE)}",
        f"URL:{SITE}",
        "TRANSP:TRANSPARENT",
    ]
    for days in alarms:
        # All-day events: remind at 9:00 local time on the day (or N days before).
        trigger = "PT9H" if days == 0 else f"-P{days - 1}DT15H"
        lines += ["BEGIN:VALARM", "ACTION:DISPLAY", f"DESCRIPTION:{esc(title)}",
                  f"TRIGGER:{trigger}", "END:VALARM"]
    lines.append("END:VEVENT")
    return lines


def calendar(events, name):
    lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//antarctica28//trip page//EN",
             "CALSCALE:GREGORIAN", "METHOD:PUBLISH", f"X-WR-CALNAME:{esc(name)}"]
    for ev in events:
        lines += vevent(ev)
    lines.append("END:VCALENDAR")
    return "\r\n".join(fold(l) for l in lines) + "\r\n"


def google_link(ev):
    eid, title, start, end, desc, _ = ev
    q = {"action": "TEMPLATE", "text": title,
         "dates": f"{start:%Y%m%d}/{end + timedelta(days=1):%Y%m%d}",
         "details": desc + " Details: " + SITE}
    return "https://calendar.google.com/calendar/render?" + urlencode(q)


def main():
    out = Path(__file__).resolve().parent.parent / "calendar"
    out.mkdir(exist_ok=True)
    for ev in EVENTS:
        (out / f"{ev[0]}.ics").write_text(calendar([ev], "Antarctica 2028"), encoding="utf-8", newline="")
    (out / "all.ics").write_text(calendar(EVENTS, "Antarctica 2028 key dates"), encoding="utf-8", newline="")
    for ev in EVENTS:
        print(ev[0], google_link(ev))


if __name__ == "__main__":
    main()
