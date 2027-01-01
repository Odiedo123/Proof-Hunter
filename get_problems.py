"""Save MathNet competition problems into bank.js so the site does not depend on the live server.

Run it in the site folder:  python3 get_problems.py
"""
import json, os, time, urllib.error, urllib.parse, urllib.request

BASE = os.environ.get("MATHNET_BASE", "https://datasets-server.huggingface.co")
CONFIGS = [
    "IMO",
    "JBMO",
    "European_Girls'_Mathematical_Olympiad_EGMO",
    "Asia_Pacific_Mathematics_Olympiad_APMO",
    "Balkan_Mathematical_Olympiad",
    "Romanian_Master_of_Mathematics_RMM",
]
KEEP = ["id", "country", "competition", "problem_markdown", "topics_flat"]
WAIT = float(os.environ.get("MATHNET_WAIT", "10"))


def get(config, offset):
    query = urllib.parse.urlencode({"dataset": "ShadenA/MathNet", "config": config,
                                    "split": "train", "offset": offset, "length": 100})
    for attempt in range(1, 6):
        try:
            with urllib.request.urlopen(f"{BASE}/rows?{query}", timeout=90) as response:
                return json.load(response)
        except urllib.error.HTTPError as error:
            reason = f"{error.code} {error.read()[:200].decode(errors='replace')}"
        except Exception as error:
            reason = str(error)
        print(f"  try {attempt} of 5 failed: {reason}")
        if attempt < 5:
            time.sleep(WAIT * attempt)
    return None


def main():
    bank = {}
    # Keep anything an earlier run saved, in case the server fails this time.
    if os.path.exists("bank.js"):
        with open("bank.js", encoding="utf-8") as f:
            bank = json.loads(f.read().split("=", 1)[1].rstrip().rstrip(";"))
    for config in CONFIGS:
        print(config)
        rows, offset, total, complete = [], 0, 1, True
        while offset < total:
            data = get(config, offset)
            if data is None:
                complete = False
                break
            total = data.get("num_rows_total", 0)
            for item in data.get("rows", []):
                row = item["row"]
                if not row.get("images") and row.get("problem_markdown"):
                    rows.append({k: row.get(k) for k in KEEP})
            offset += 100
            time.sleep(1)
        if rows and (complete or len(rows) > len(bank.get(config, []))):
            bank[config] = rows
        print(f"  saved {len(bank.get(config, []))} problems")
    total = sum(len(v) for v in bank.values())
    if not total:
        print("\nNothing could be downloaded. bank.js was not written. Copy the messages above.")
        return
    with open("bank.js", "w", encoding="utf-8") as f:
        f.write("window.MATHNET_BANK = " + json.dumps(bank, ensure_ascii=False) + ";\n")
    print(f"\nDone: {total} problems written to bank.js")


if __name__ == "__main__":
    main()
