"""Tells every installed app about the release that was just published."""
import base64, json, os, subprocess, sys, tempfile, time, urllib.parse, urllib.request

raw = os.environ.get("SERVICE_ACCOUNT", "").strip()
if not raw:
    sys.exit(print("FIREBASE_SERVICE_ACCOUNT is not set, so no push was sent."))
account = json.loads(raw)


def b64(data):
    return base64.urlsafe_b64encode(data).rstrip(b"=")


def post(url, data, headers):
    return json.load(urllib.request.urlopen(urllib.request.Request(url, data, headers), timeout=30))


now = int(time.time())
token_url = "https://oauth2.googleapis.com/token"
claims = {"iss": account["client_email"], "scope": "https://www.googleapis.com/auth/firebase.messaging",
          "aud": token_url, "iat": now, "exp": now + 600}
unsigned = b64(json.dumps({"alg": "RS256", "typ": "JWT"}).encode()) + b"." + b64(json.dumps(claims).encode())
with tempfile.NamedTemporaryFile("w") as key:
    key.write(account["private_key"])
    key.flush()
    signature = subprocess.run(["openssl", "dgst", "-sha256", "-sign", key.name], input=unsigned,
                               capture_output=True, check=True).stdout
assertion = (unsigned + b"." + b64(signature)).decode()
token = post(token_url, urllib.parse.urlencode({"grant_type": "urn:ietf:params:oauth:grant-type:jwt-bearer",
                                                "assertion": assertion}).encode(), {})["access_token"]
message = {"topic": "updates", "android": {"priority": "HIGH"},
           "data": {"code": os.environ["CODE"], "name": os.environ["NAME"], "notes": os.environ["NOTES"][:1000]}}
post(f"https://fcm.googleapis.com/v1/projects/{account['project_id']}/messages:send",
     json.dumps({"message": message}).encode(),
     {"Authorization": "Bearer " + token, "Content-Type": "application/json"})
print("Push sent.")
