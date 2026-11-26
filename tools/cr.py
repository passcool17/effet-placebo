import sys,json,urllib.request,urllib.parse,re
def get(u):
    return urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0 (mailto:passcool17@users.noreply.github.com)'}),timeout=30).read().decode()
import time
for q in sys.argv[1:]:
    time.sleep(2)
    r=json.loads(get('https://api.crossref.org/works?rows=2&mailto=passcool17@users.noreply.github.com&select=DOI,title,author,container-title,issued,volume,page,type&query.bibliographic='+urllib.parse.quote(q)))['message']['items']
    print('=== ',q)
    for it in r[:2]:
        au=', '.join(a.get('family','') for a in it.get('author',[])[:4])
        print(' -',it['DOI'],'|',it['title'][0][:110],'|',au,'|',(it.get('container-title') or [''])[0],it['issued']['date-parts'][0][0],it.get('volume'),it.get('page'))
    doi=r[0]['DOI']
    try:
        ids=json.loads(get('https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?db=pubmed&retmode=json&term='+urllib.parse.quote(doi+'[aid]')))['esearchresult']['idlist']
        if ids:
            x=get(f'https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi?db=pubmed&retmode=xml&id={ids[0]}')
            ab=' '.join(re.sub('<[^>]+>','',a) for a in re.findall(r'<AbstractText[^>]*>(.*?)</AbstractText>',x,re.S))
            print('PMID',ids[0]); print('ABS',ab[:2200])
    except Exception as e: print('err',e)
    print()
