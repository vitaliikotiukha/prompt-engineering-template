import json
import re
import sys


def main() -> None:
    try:
        raw_input = sys.stdin.read()
        if not raw_input.strip():
            print(json.dumps({"decision": "allow"}))
            return

        payload = json.loads(raw_input)
        tool_call = payload.get("toolCall", {})
        command = tool_call.get("args", {}).get("CommandLine", "")

        # Dangerous patterns to guard against
        dangerous_patterns = [
            r"rm\s+-rf",
            r"rmdir\s+/[sS]",
            r"del\s+/[sS]/[qQ]",
            r"Remove-Item.*-Recurse.*-Force",
            r"git\s+reset\s+--hard",
            r"git\s+clean\s+-[a-zA-Z]*f",
            r"git\s+push\s+.*--force",
            r"drop\s+database",
            r">.*backend/data/.*\.json",  # Direct redirection wiping data files
        ]

        for pattern in dangerous_patterns:
            if re.search(pattern, command, re.IGNORECASE):
                print(
                    json.dumps(
                        {
                            "decision": "ask",
                            "reason": (
                                f"Potentially destructive command detected: '{command}'. "
                                "Please confirm execution."
                            ),
                        }
                    )
                )
                return

        print(json.dumps({"decision": "allow"}))

    except Exception:
        # Fallback to allow if script encounters parsing error so it does not deadlock the agent
        print(json.dumps({"decision": "allow"}))


if __name__ == "__main__":
    main()
