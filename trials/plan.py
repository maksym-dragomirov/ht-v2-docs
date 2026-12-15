"""Two fresh planning calls. Keep the acceptance oracle and adapter fixed between versions."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"dark-factory"))
import factory
from workflow import new_session
from dispatch import load, save, read

feature = Path("stories",sys.argv[1])
route = factory.ROOT/"orchestrator/economy.yaml"
session = new_session(route,feature)
story = load(feature/"story.json")
assert story["synthetic"]
brief = feature/"brief.md"
if not brief.exists() and Path("brief.md").is_file():
    brief = Path("brief.md")
data = {"brief":read(brief) if brief.exists() else story["user"], "architecture":story["architecture"]}
for role,doc in [("business-analyst","business"),("architect","technical")]:
    path = feature/(doc+".md")
    if not path.exists():
        answer = session.ask(role,"Write a synthetic, unapproved rehearsal "+doc+
                             " note under 125 words. No invented measurements. Source "+story["sources"][0],
                             data,'{"markdown":"short note"}')
        path.write_text(answer["markdown"],encoding="utf-8")
    data[doc]=read(path)
print(session.totals())
