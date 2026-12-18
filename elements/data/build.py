"""Build elements-data/: elements.csv, milestones.csv from hand-reviewed figures.

Every number below was read from the cited source on 2026-12-15. Wikipedia sources
are pinned to the exact revision read (oldid), so they stay reproducible.
"""
import csv, os, statistics, sys

OUT = sys.argv[1]
os.makedirs(OUT, exist_ok=True)

REV = {}
for line in open(os.path.join(os.path.dirname(__file__), "wikipedia-revisions.txt"), encoding="utf-8"):
    sym, *rest = line.split()
    REV[sym] = rest[-1]

def W(sym):
    return f"https://en.wikipedia.org/w/index.php?oldid={REV[sym]}"

def F(slug):
    return f"https://www.fedidb.org/software/{slug}"

ZACKS = "https://www.zacks.com/stock/news/2980559/reddit-gains-from-strong-user-growth-can-it-outpace-pins-snap"
AVC = "https://avc.com/2007/11/the-biggest-soc/"
IG3B = "https://techcrunch.com/2025/09/24/instagram-now-has-3-billion-monthly-active-users-will-test-features-to-help-users-control-their-feeds"
XS1 = "https://dev.to/atul9015/how-many-people-use-x-in-2026-mau-dau-21oi"
TK2B = "https://jingdaily.com/intels/2026-04/29/tiktok-tops-2-billion-users-shop-gmv-climbs-94-in-2025"
FEDI_DATE = "2026-12-15"

# Main series, in table order: sym, name, category, launched, shutdown (or None)
MAIN = [
    ('Us','Usenet',1980,'Forum & link',None),('Ir','IRC',1988,'Messaging',None),('Iq','ICQ',1996,'Messaging',2024),
    ('Sx','Six Degrees',1997,'Social network',2001),('Am','AIM',1997,'Messaging',2017),('Mn','MSN Messenger',1999,'Messaging',2013),
    ('Lj','LiveJournal',1999,'Publishing',None),('Bl','Blogger',1999,'Publishing',None),('Da','DeviantArt',2000,'Creative & niche',None),
    ('Fr','Friendster',2002,'Social network',2015),('Lf','Last.fm',2002,'Audio',None),('Li','LinkedIn',2003,'Work & code',None),
    ('Ms','Myspace',2003,'Social network',None),('Wp','WordPress',2003,'Publishing',None),('Sk','Skype',2003,'Messaging',2025),
    ('St','Steam',2003,'Creative & niche',None),('Fb','Facebook',2004,'Social network',None),('Fl','Flickr',2004,'Photo',None),
    ('Ok','Orkut',2004,'Social network',2014),('Dg','Digg',2004,'Forum & link',None),('Vm','Vimeo',2004,'Video & live',None),
    ('Yt','YouTube',2005,'Video & live',None),('Rd','Reddit',2005,'Forum & link',None),('Be','Behance',2005,'Creative & niche',None),
    ('X','X (Twitter)',2006,'Microblog',None),('Tb','Tumblr',2007,'Publishing',None),('Sn','SoundCloud',2007,'Audio',None),
    ('Hn','Hacker News',2007,'Work & code',None),('Gr','Goodreads',2007,'Creative & niche',None),('Gh','GitHub',2008,'Work & code',None),
    ('So','Stack Overflow',2008,'Work & code',None),('Sp','Spotify',2008,'Audio',None),('Wa','WhatsApp',2009,'Messaging',None),
    ('Qu','Quora',2009,'Forum & link',None),('Dr','Dribbble',2009,'Creative & niche',None),('Sv','Strava',2009,'Creative & niche',None),
    ('Ig','Instagram',2010,'Photo',None),('Pn','Pinterest',2010,'Photo',None),('Sc','Snapchat',2011,'Social network',None),
    ('Tv','Twitch',2011,'Video & live',None),('Gp','Google+',2011,'Social network',2019),('Wc','WeChat',2011,'Messaging',None),
    ('Lb','Letterboxd',2011,'Creative & niche',None),('Mm','Medium',2012,'Publishing',None),('Vn','Vine',2013,'Video & live',2017),
    ('Tg','Telegram',2013,'Messaging',None),('Pt','Patreon',2013,'Creative & niche',None),('Sg','Signal',2014,'Messaging',None),
    ('Dc','Discord',2015,'Messaging',None),('Tk','TikTok',2016,'Video & live',None),('Ss','Substack',2017,'Publishing',None),
    ('Br','BeReal',2020,'Photo',None),('Th','Threads',2023,'Microblog',None),('Bs','Bluesky',2023,'Microblog',None),
]
FED = [('Fi','Friendica',2010),('Di','diaspora*',2010),('Mk','Misskey',2014),('Hz','Hubzilla',2015),('Md','Mastodon',2016),
       ('Pl','Pleroma',2016),('Pe','PeerTube',2018),('Pf','Pixelfed',2018),('Fw','Funkwhale',2018),('Wf','WriteFreely',2018),
       ('Le','Lemmy',2019),('Mz','Mobilizon',2020),('Bw','BookWyrm',2020),('Gs','GoToSocial',2021),('Ak','Akkoma',2022)]

# Milestones: sym, date (YYYY, YYYY-MM or YYYY-MM-DD), users, metric, source, confidence, note
# metric: registered | MAU | DAU | DAUq | users (unspecified) | concurrent | paying | monthly_visitors
# confidence: A company filing/announcement read directly; B Wikipedia citing a company or press figure;
#             C third-party estimate or tracker; D weak/secondhand, use with care
M = [
    ('Ir','2001',6_000_000,'concurrent',W('Ir'),'B','simultaneous users'),
    ('Ir','2005',10_000_000,'users',W('Ir'),'B','2004-2005'),
    ('Ir','2021',350_000,'users',W('Ir'),'B','around 350k'),
    ('Iq','2001',100_000_000,'registered',W('Iq'),'B','peak, "more than 100 million accounts"'),
    ('Iq','2022',11_000_000,'MAU',W('Iq'),'B','about 11 million monthly users'),
    ('Sx','2000',3_500_000,'registered',W('Sx'),'B','"at its height"'),
    ('Am','2006-06',63_000_000,'users',AVC,'D','secondhand (AVC quoting Wikipedia, 2007); sources range 34M-100M'),
    ('Mn','2009-06',330_000_000,'MAU',W('Mn'),'B','Microsoft-reported'),
    ('Lj','2012',39_663_771,'registered',W('Lj'),'B','1,790,795 "active in some way"'),
    ('Lj','2012',1_790_795,'users',W('Lj'),'B','accounts "active in some way"'),
    ('Da','',110_000_000,'registered',W('Da'),'B','infobox, no date'),
    ('Fr','2008',115_000_000,'registered',W('Fr'),'B','"more than 115 million"'),
    ('Fr','2010-06',8_200_000,'users',W('Fr'),'B','infobox'),
    ('Lf','2012-03',43_000_000,'registered',W('Lf'),'C','lower bound: accounts exposed in the 2012 breach'),
    ('Li','2007-04',10_000_000,'registered',W('Li'),'B',''),
    ('Li','2023-02',310_000_000,'MAU',W('Li'),'D','Wikipedia flags this source as unreliable'),
    ('Li','2026-03',1_300_000_000,'registered',W('Li'),'B',''),
    ('Ms','2007',300_000_000,'registered',W('Ms'),'B','"more than 300 million"'),
    ('Sk','2023-02',36_000_000,'DAU',W('Sk'),'B','"used by 36 million people each day"'),
    ('St','2015-12',125_000_000,'registered',W('St'),'B','"active accounts" per Valve'),
    ('St','2017-08',67_000_000,'MAU',W('St'),'B','33M DAU, 14M peak concurrent'),
    ('Fb','2008',100_000_000,'registered',W('Fb'),'B',''),
    ('Fb','2010-07',500_000_000,'registered',W('Fb'),'B',''),
    ('Fb','2012-10',1_000_000_000,'MAU',W('Fb'),'B',''),
    ('Fb','2017-06',2_000_000_000,'MAU',W('Fb'),'B',''),
    ('Fb','2026-03',3_070_000_000,'MAU',W('Fb'),'B',''),
    ('Fl','2019-05',100_000_000,'registered',W('Fl'),'B','"100+ million accounts" migrated to SmugMug'),
    ('Fl','',112_000_000,'users',W('Fl'),'B','infobox, no date'),
    ('Vm','2021',260_000_000,'users',W('Vm'),'B','1.6M paying subscribers'),
    ('Vm','2023',300_000_000,'users',W('Vm'),'B','infobox'),
    ('Yt','2024-01',2_700_000_000,'MAU',W('Yt'),'B',''),
    ('Rd','2025',121_400_000,'DAUq',W('Rd'),'B','infobox says DAU; Reddit reports DAUq'),
    ('Rd','2026-06',130_300_000,'DAUq',ZACKS,'B','Q2 2026 earnings, via Zacks'),
    ('Be','',56_000_000,'users',W('Be'),'B','infobox, no date'),
    ('X','2012-03',140_000_000,'users',W('X'),'B',''),
    ('X','2012-12',200_000_000,'MAU',W('X'),'B',''),
    ('X','2026-03',550_000_000,'MAU',XS1,'C','X and Grok combined, per SpaceX S-1 (secondhand); not comparable'),
    ('Sn','2023',140_000_000,'MAU',W('Sn'),'B','"140 million users monthly"'),
    ('Gr','2013',16_000_000,'registered',W('Gr'),'B','members at Amazon acquisition'),
    ('Gh','2013-01',3_000_000,'registered',W('Gh'),'B',''),
    ('Gh','2025-05',150_000_000,'registered',W('Gh'),'B',''),
    ('So','2025-06',29_000_000,'registered',W('So'),'B',''),
    ('Sp','2024',640_000_000,'MAU',W('Sp'),'B','252M paying'),
    ('Sp','2025-12',751_000_000,'MAU',W('Sp'),'B','290M paying'),
    ('Sp','2026-03',788_000_000,'MAU',W('Sp'),'B','306M paying'),
    ('Wa','2013-02',200_000_000,'MAU',W('Wa'),'B','"active users"'),
    ('Wa','2013-12',400_000_000,'MAU',W('Wa'),'B',''),
    ('Wa','2014-08',600_000_000,'users',W('Wa'),'B',''),
    ('Wa','2015',900_000_000,'users',W('Wa'),'B',''),
    ('Wa','2020-02',2_000_000_000,'MAU',W('Wa'),'B','"active users"'),
    ('Wa','2025-05',3_000_000_000,'MAU',W('Wa'),'B',''),
    ('Qu','2020',300_000_000,'monthly_visitors',W('Qu'),'B',''),
    ('Dr','',16_000_000,'users',W('Dr'),'B','infobox, no date'),
    ('Sv','2020',50_000_000,'registered',W('Sv'),'B',''),
    ('Ig','2010-12',1_000_000,'registered',W('Ig'),'B','two months after launch'),
    ('Ig','2011',10_000_000,'registered',W('Ig'),'B',''),
    ('Ig','2018-06',1_000_000_000,'MAU',W('Ig'),'B',''),
    ('Ig','2022',2_000_000_000,'MAU',IG3B,'A','per the 3B announcement'),
    ('Ig','2025-09',3_000_000_000,'MAU',IG3B,'A','Zuckerberg announcement'),
    ('Pn','2013-02',48_700_000,'users',W('Pn'),'B','comScore'),
    ('Pn','2016-10',150_000_000,'MAU',W('Pn'),'B',''),
    ('Pn','2024',553_000_000,'MAU',W('Pn'),'B',''),
    ('Pn','2026-06',640_000_000,'MAU',ZACKS,'B','Q2 2026 earnings, via Zacks'),
    ('Sc','2026-06',971_000_000,'MAU',ZACKS,'B','Q2 2026 earnings, via Zacks; 493M DAU'),
    ('Sc','2026-06',493_000_000,'DAU',ZACKS,'B','Q2 2026 earnings, via Zacks'),
    ('Tv','2020-02',15_000_000,'DAU',W('Tv'),'B','1.4M average concurrent'),
    ('Gp','2011-07',10_000_000,'users',W('Gp'),'B','two weeks after launch'),
    ('Gp','2011-10',40_000_000,'users',W('Gp'),'B',''),
    ('Gp','2011-12',90_000_000,'users',W('Gp'),'B',''),
    ('Gp','2013-10',300_000_000,'MAU',W('Gp'),'B','active in the stream; 540M counted across Google properties'),
    ('Wc','2016',889_000_000,'MAU',W('Wc'),'B',''),
    ('Wc','2018',1_000_000_000,'MAU',W('Wc'),'B',''),
    ('Wc','2022-01',1_200_000_000,'users',W('Wc'),'B',''),
    ('Lb','2026-12',35_000_000,'registered',W('Lb'),'B','"over 35 million"'),
    ('Mm','2015',25_000_000,'users',W('Mm'),'B',''),
    ('Mm','2017-05',60_000_000,'monthly_visitors',W('Mm'),'B','unique monthly readers, company figure'),
    ('Vn','2015-12',200_000_000,'MAU',W('Vn'),'B','"active users"'),
    ('Tg','2014-03',35_000_000,'MAU',W('Tg'),'B','15M DAU'),
    ('Tg','2025-03',1_000_000_000,'MAU',W('Tg'),'B',''),
    ('Pt','2026-04',80_000_000,'registered',W('Pt'),'B','not all paying; ~3M monthly active patrons'),
    ('Sg','2025',70_000_000,'MAU',W('Sg'),'B','approximate'),
    ('Dc','2021',350_000_000,'registered',W('Dc'),'B',''),
    ('Dc','2024',227_000_000,'MAU',W('Dc'),'B',''),
    ('Tk','2020-07',800_000_000,'MAU',W('Tk'),'B','excluding Douyin'),
    ('Tk','2021-09',1_000_000_000,'MAU',W('Tk'),'B',''),
    ('Tk','2026-03',2_000_000_000,'MAU',TK2B,'C','third-party estimate; TikTok does not publish MAU'),
    ('Ss','2021-08',250_000,'paying',W('Ss'),'B',''),
    ('Ss','2021-11',500_000,'paying',W('Ss'),'B',''),
    ('Br','2022-08',21_600_000,'MAU',W('Br'),'B','10M DAU'),
    ('Br','2022-08',73_500_000,'users',W('Br'),'B','peak, July-August 2022'),
    ('Br','2023-02',47_800_000,'MAU',W('Br'),'B','13M DAU'),
    ('Br','2024-01',23_000_000,'users',W('Br'),'B',''),
    ('Th','2023-07',8_000_000,'DAU',W('Th'),'B','after the launch spike fell >80%'),
    ('Th','2026-06',500_000_000,'MAU',W('Th'),'B',''),
    ('Bs','2023-09',1_000_000,'registered',W('Bs'),'B',''),
    ('Bs','2023-11',2_000_000,'registered',W('Bs'),'B',''),
    ('Bs','2024-10',13_000_000,'registered',W('Bs'),'B',''),
    ('Bs','2025-04',35_000_000,'registered',W('Bs'),'B',''),
    ('Bs','2025-08',38_500_000,'registered',W('Bs'),'B',''),
    ('Bs','2026-12',48_000_000,'registered',W('Bs'),'B','"over 48 million"; MAU much lower (tracker estimates ~5M)'),
    ('Di','',859_000,'registered',W('Di'),'B','not on FediDB (diaspora* does not use ActivityPub)'),
    ('Md','2022-11',7_000_000,'registered',W('Md'),'B',''),
    ('Md','2022-12',2_500_000,'MAU',W('Md'),'B','peak, early December 2022'),
    ('Md','2023-03',10_000_000,'registered',W('Md'),'B','Wikipedia; FediDB counts fewer (crawled servers only)'),
]
# FediDB snapshot: registered users, MAU (None = not reported), servers
FEDIDB = {
    'Fi':('friendica',22326,3345,85),'Mk':('misskey',1245825,1377,1058),'Hz':('hubzilla',10056,1110,80),
    'Md':('mastodon',8795545,669843,8673),'Pl':('pleroma',58204,2379,248),'Pe':('peertube',404864,19717,1573),
    'Pf':('pixelfed',1279849,114242,618),'Fw':('funkwhale',2450,103,25),'Wf':('writefreely',185176,19817,543),
    'Le':('lemmy',454732,29520,392),'Mz':('mobilizon',78603,None,134),'Bw':('bookwyrm',36282,637,69),
    'Gs':('gotosocial',2007,None,605),'Ak':('akkoma',35208,2472,375),
}
for sym,(slug,reg,mau,srv) in FEDIDB.items():
    M.append((sym,FEDI_DATE,reg,'registered',F(slug),'C',f'FediDB snapshot, {srv} servers'))
    if mau:
        M.append((sym,FEDI_DATE,mau,'MAU',F(slug),'C','FediDB snapshot' + ('; most servers do not report MAU' if sym=='Mk' else '')))

NOTES = {
    'Us':'Still carried by commercial providers; no user count exists.',
    'Sx':'Wikipedia: closed 30 Dec 2000; the table uses 2001.',
    'Bl':'Google publishes no user figures.',
    'Fr':'Original closed 2015; Wikipedia records a relaunch announced 2023, live April 2026.',
    'Wp':'The table year (2003) is the WordPress software; WordPress.com launched 2005.',
    'Ok':'Google never disclosed Orkut user counts.',
    'Dg':'No reliable user figures.',
    'Tb':'No official MAU series; third-party estimates conflict (60M-135M).',
    'Sn':'Founded 2007, public launch 2008.',
    'Hn':'Y Combinator publishes no user figures.',
    'Gr':'Founded Dec 2006, launched Jan 2007.',
    'Qu':'Founded 2009, public 2010.',
    'Pn':'Founded Dec 2009, launched 2010.',
    'X':'Last comparable public figures predate the 2022 take-private.',
    'Bs':'Invite-only 2023, public Feb 2024.',
    'Di':'diaspora* uses its own protocol, so ActivityPub trackers miss it.',
    'Gs':'Mostly single-user servers that do not report activity.',
    'Mz':'Servers do not report MAU.',
}

RANK = {'MAU':5,'DAU':4,'DAUq':4,'concurrent':3,'users':2,'monthly_visitors':2,'paying':1,'registered':0}

def key(d):
    return d or '0000'

rows = []
allrows = [(s,n,y,c,e,'main') for s,n,y,c,e in MAIN] + [(s,n,y,'Federated',None,'federated') for s,n,y in FED]
for z,(sym,name,year,cat,end,series) in enumerate(allrows, start=1):
    ms = [m for m in M if m[0]==sym]
    dated = [m for m in ms if m[1]]
    latest = max(dated, key=lambda m:(key(m[1]), RANK[m[3]])) if dated else (ms[0] if ms else None)
    peak = max(ms, key=lambda m:m[2]) if ms else None
    rows.append({
        'z':z,'symbol':sym,'name':name,'category':cat,'series':series,'launched':year,'shutdown':end or '',
        'status':'decayed' if end else 'active','lifespan_years':(end-year) if end else '',
        'latest_users':latest[2] if latest else '','latest_metric':latest[3] if latest else '',
        'latest_asof':latest[1] if latest else '','latest_source':latest[4] if latest else '',
        'peak_users':peak[2] if peak else '','peak_metric':peak[3] if peak else '','peak_asof':peak[1] if peak else '',
        'peak_source':peak[4] if peak else '',
        'latest_confidence':latest[5] if latest else '','peak_confidence':peak[5] if peak else '',
        'notes':NOTES.get(sym,''),
    })

with open(os.path.join(OUT,'elements.csv'),'w',newline='',encoding='utf-8') as f:
    w = csv.DictWriter(f, fieldnames=list(rows[0].keys())); w.writeheader(); w.writerows(rows)
with open(os.path.join(OUT,'milestones.csv'),'w',newline='',encoding='utf-8') as f:
    w = csv.writer(f); w.writerow(['symbol','date','users','metric','confidence','source','note'])
    for m in sorted(M, key=lambda m:(m[0], key(m[1]))):
        w.writerow([m[0],m[1],m[2],m[3],m[5],m[4],m[6]])

dead = [r for r in rows if r['status']=='decayed']
spans = sorted(r['lifespan_years'] for r in dead)
print('elements', len(rows), 'milestones', len(M))
print('with any user figure', sum(1 for r in rows if r['peak_users']!=''))
print('decayed', len(dead), 'lifespans', spans, 'median', statistics.median(spans))
print('missing', [r['name'] for r in rows if r['peak_users']==''])
