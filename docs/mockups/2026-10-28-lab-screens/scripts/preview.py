import re, sys, os
M, P = sys.argv[1], sys.argv[2]
ids = {"0b1698c9c210940e5677262a4d1adf9c":"hero.png","5911f0c6d79608a4ca098e15d323db92":"specimen.png","2b66063d07d950c76c8fc54ac9d40125":"rifle.png",
"1e4f0e1827f621fdc568709ca5a18e59":"hero_rifle.png","b7ff88345c452b3425e703a05de2034c":"lab_scene.png","019453dbbeb6c2f5ad6d4972d9d39ecd":"hero_rifle2.png",
"3a861c56d1fddde49f8499c1d23b98c4":"lab_after.png","9b10c62927c088473dc107cf04128df0":"desk.png","3e9cf60e7fdf9f575e4b78b1e64c4a74":"desk_top.png",
"7fe5dfffc7a78682487a9a97d9e23dc4":"desk.png","490ef4700737139f9a975db94f4a2b19":"desk_top.png","dc0767d3fa95ea77dafe435752ec4209":"desk_top.png","eece17776d8c03a7c0628f65170d7abd":"boss.png",
"b268c5da031e0c721f008f3a4c036959":"i_pocket-boom.png","1ecbe93a560bdc663ffc82f410c34d34":"i_boing-bullets.png","eeee7d9efe66badfc5a97639407fce50":"i_daisy-zapper.png",
"4704938342aa9b4c02f79af84874413f":"i_frostbite-fang.png","19921ea6abd9eed01620105f71b529d1":"i_rage-juice.png","f43b0d84acda3e01a660a99689815b21":"crt.png",
"1a1bba8083bb36b9e435a3b687c49241":"archive.png","a79b27dd115c49e8bffaa3ba2134ac9a":"silhouette.png","c7da4fd91283d8909febc16dcf6f7d38":"arena.png",
"d326290c81cbf5cdcb31b34d775821a0":"intake_desk.png","4b3fbb3fa33d5444f04c04040a4c9575":"intake_top.png"}
for f in os.listdir(M + "/project"):
    if not f.endswith(".dc.html"): continue
    s = open(M + "/project/" + f).read()
    helm = re.search(r"<helmet>(.*?)</helmet>", s, re.S).group(1)
    body = re.search(r"</helmet>(.*?)</x-dc>", s, re.S).group(1)
    body = re.sub(r"<sc-if[^>]*>", "", body).replace("</sc-if>", "")
    body = re.sub(r'="\{\{[^}]*\}\}"', '=""', body).replace("{{stampOpacity}}", "0.25")
    html = "<!doctype html><html><head><meta charset='utf-8'>" + helm + "</head><body>" + body + "</body></html>"
    for k, v in ids.items(): html = html.replace("/_blob/" + k, v)
    open(P + "/" + f.replace(".dc.html", ".html"), "w").write(html)
print("ok")
