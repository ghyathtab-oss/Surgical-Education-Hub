"""Collect only the Arabic cumulative total, never the daily or ceasefire figures."""
import datetime as dt, re, html, os, json, urllib.request, pathlib, sys
path=pathlib.Path('public/gaza.json')
def read(url):
    with urllib.request.urlopen(url,timeout=18) as r:
        return r.read(2500000).decode()
def reports(source):
    parts=re.split(r'data-post="mohmediagaza/(\d+)"',source,flags=re.I)
    for post,block in zip(parts[1::2],parts[2::2]):
        body=block.split('tgme_widget_message_footer')[0]
        s=' '.join(html.unescape(re.sub('<[^>]+>',' ',body)).replace('٬',',').split())
        m=re.search(r'الحصيلة التراكمية منذ (?:بداية|بدء) العدوان على قطاع غزة\s*[:：]?\s*[^\w]{0,12}إجمالي عدد الشهداء\s*[:：]\s*([0-9]{2,3},?[0-9]{3})\s*شه',s)
        day=re.search(r'(\d{1,2}) (يناير|فبراير|مارس|أبريل|مايو|يونيو|يوليو|أغسطس|سبتمبر|أكتوبر|نوفمبر|ديسمبر) (20\d\d)',s[m.end():]) if m else None
        if not day: continue
        d,month,y=day.groups()
        month='يناير فبراير مارس أبريل مايو يونيو يوليو أغسطس سبتمبر أكتوبر نوفمبر ديسمبر'.split().index(month)+1
        try: date=dt.date(int(y),month,int(d))
        except ValueError: continue
        if date<=dt.date.today():
            yield dict(count=int(m[1].replace(',','')),date=date.isoformat(),post=int(post))
def refresh():
    current=json.loads(path.read_text())
    owner,repo=os.environ['GITHUB_REPOSITORY'].split('/')
    try:
        previous=json.loads(read(f'https://{owner}.github.io/{repo}/gaza.json'))
        if (type(previous['post']) is int and type(previous['count']) is int and
            70000<previous['count']<500000 and previous['post']>current['post'] and
            current['date']<=previous['date']<=dt.date.today().isoformat() and
            dt.date.fromisoformat(previous['date'])):
            current={k:previous[k] for k in current}
    except Exception as e:
        print('Previous deployment unavailable',e)
        if os.getenv('GITHUB_EVENT_NAME')=='schedule': sys.exit('Keeping published version')
    before=current.copy()
    try:
        for entry in sorted(reports(read('https://t.me/s/mohmediagaza')),key=lambda v:v['post']):
            if entry['post']>current['post'] and entry['date']>=current['date'] and abs(entry['count']-current['count'])<2000:
                current=entry
    except Exception as e: print('No new verified report',e)
    path.write_text(json.dumps(current))
    print(current)
    if current==before and os.getenv('GITHUB_EVENT_NAME')=='schedule':
        with open(os.environ['GITHUB_OUTPUT'],'a') as out: print('unchanged=yes',file=out)
if __name__=='__main__': refresh()
