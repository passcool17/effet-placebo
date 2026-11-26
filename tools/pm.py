import sys,json,urllib.request,urllib.parse,re
def get(u):
    return urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0'}),timeout=30).read().decode()
for q in sys.argv[1:]:
    ids=json.loads(get('https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?db=pubmed&retmode=json&retmax=2&term='+urllib.parse.quote(q)))['esearchresult']['idlist']
    print('=== QUERY',q,ids)
    for i in ids[:1]:
        x=get(f'https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi?db=pubmed&retmode=xml&id={i}')
        t=re.search(r'<ArticleTitle>(.*?)</ArticleTitle>',x,re.S)
        j=re.search(r'<Title>(.*?)</Title>',x,re.S)
        y=re.search(r'<PubDate>.*?<Year>(\d+)</Year>',x,re.S)
        vol=re.search(r'<Volume>(.*?)</Volume>',x); pg=re.search(r'<MedlinePgn>(.*?)</MedlinePgn>',x)
        au=re.findall(r'<LastName>(.*?)</LastName>\s*<ForeName>(.*?)</ForeName>',x)[:4]
        ab=' '.join(re.sub('<[^>]+>','',a) for a in re.findall(r'<AbstractText[^>]*>(.*?)</AbstractText>',x,re.S))
        doi=re.search(r'<ArticleId IdType="doi">(.*?)</ArticleId>',x)
        print('PMID',i,'|',t.group(1) if t else '', '|',j.group(1) if j else '', y.group(1) if y else '', vol.group(1) if vol else '',pg.group(1) if pg else '', '| doi',doi.group(1) if doi else '')
        print('AUTH',au)
        print('ABS',ab[:1800]); print()
