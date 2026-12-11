import json, pathlib, re, urllib.request, xml.etree.ElementTree as ET
from html.parser import HTMLParser
CHANNEL = "https://www.youtube.com/@%E5%BF%83%E6%B5%81-h1e"
def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": "HeartFlowVideoCatalog/1.0"})
    with urllib.request.urlopen(req, timeout=30) as response:
        return response.read()
class Meta(HTMLParser):
    channel = None
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "meta" and a.get("itemprop") == "channelId":
            self.channel = a.get("content")
parser = Meta()
parser.feed(get(CHANNEL).decode("utf-8"))
channel = parser.channel
if not channel or not re.fullmatch(r"UC[\w-]{22}", channel):
    raise RuntimeError("Unable to resolve channel ID; preserving catalog")
ns = {"a":"http://www.w3.org/2005/Atom","yt":"http://www.youtube.com/xml/schemas/2015"}
root = ET.fromstring(get("https://www.youtube.com/feeds/videos.xml?channel_id="+channel))
fresh = []
for entry in root.findall("a:entry", ns):
    vid = entry.findtext("yt:videoId", namespaces=ns)
    title = entry.findtext("a:title", namespaces=ns)
    if vid and title and re.fullmatch(r"[\w-]{11}", vid):
        fresh.append({"id":vid,"title":title})
if not fresh:
    raise RuntimeError("Empty feed; preserving catalog")
path = pathlib.Path("videos/catalog.json")
old = json.loads(path.read_text(encoding="utf-8"))
ids = {v["id"] for v in fresh}
merged = fresh + [v for v in old if v["id"] not in ids]
path.write_text(json.dumps(merged, ensure_ascii=False, indent=2)+"\n", encoding="utf-8")
