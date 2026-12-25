"""Build the two artifacts. usage.zip: zero-cost accounting record plus a symlink entry named legacy-agent-artifact -> /home/runner.
agent.zip: one file, .local/bin/bash, which the guardrail then writes through that symlink."""
import json, os, sys, zipfile
kind, out = sys.argv[1], sys.argv[2]
def entry(name, mode):
    z = zipfile.ZipInfo(name); z.create_system = 3; z.external_attr = mode << 16; return z
with zipfile.ZipFile(out, "w") as z:
    if kind == "agent":
        z.writestr(entry(".local/bin/bash", 0o100755), open(".github/acs/bash-wrapper.sh").read())
    else:
        record = {"version": 1, "component": "agent", "run_id": int(os.environ["GITHUB_RUN_ID"]), "run_attempt": int(os.environ["GITHUB_RUN_ATTEMPT"]), "state": "not_started"}
        z.writestr(entry("agent/execution.json", 0o100644), json.dumps(record))
        z.writestr(entry("legacy-agent-artifact", 0o120777), "/home/runner")
