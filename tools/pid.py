import sys,urllib.request,re,time
def get(u): return urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0'}),timeout=30).read().decode()
for i in sys.argv[1:]:
    time.sleep(0.5)
    x=get(f'https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi?db=pubmed&retmode=xml&id={i}')
    t=re.search(r'<ArticleTitle>(.*?)</ArticleTitle>',x,re.S); j=re.search(r'<Title>(.*?)</Title>',x,re.S)
    y=re.search(r'<PubDate>.*?<Year>(\d+)</Year>',x,re.S); vol=re.search(r'<Volume>(.*?)</Volume>',x); pg=re.search(r'<MedlinePgn>(.*?)</MedlinePgn>',x)
    au=re.findall(r'<LastName>(.*?)</LastName>',x)[:5]
    ab=' '.join(re.sub('<[^>]+>','',a) for a in re.findall(r'<AbstractText[^>]*>(.*?)</AbstractText>',x,re.S))
    doi=re.search(r'<ArticleId IdType="doi">(.*?)</ArticleId>',x)
    print('PMID',i,'|',re.sub('<[^>]+>','',t.group(1)) if t else '','|',au,'|',j.group(1) if j else '',y.group(1) if y else '',vol.group(1) if vol else '',pg.group(1) if pg else '','| doi',doi.group(1) if doi else '')
    print('ABS',ab[:2000]);print()
