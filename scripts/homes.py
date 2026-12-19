"""Run with the Kaggle Bengaluru House Data zip. Keep existing demo IDs stable."""
import csv, io, json, random, sys, zipfile
from pathlib import Path
path = Path('lib/properties.json')
original = json.loads(path.read_text())[:108]
areas = {v['area'] for v in original}
records = {}
with zipfile.ZipFile(sys.argv[1]) as archive:
    rows = csv.DictReader(io.TextIOWrapper(archive.open('Bengaluru_House_Data.csv'), encoding='utf-8-sig'))
    for index, row in enumerate(rows, 2):
        area, bhk = ' '.join(row['location'].split()), row['size']
        if area not in areas or bhk not in ['2 BHK','3 BHK']:
            continue
        try:
            sqft, price = float(row['total_sqft']), float(row['price'])
        except ValueError:
            continue
        if not sqft.is_integer() or sqft <= 0:
            continue
        key = (area,bhk,int(sqft),price)
        records.setdefault(key,dict(area=area,bhk=bhk,sqft=int(sqft),lakhs=price,
          row=index,bath=row['bath'],balcony=row['balcony'],basis=' '.join(row['area_type'].split()),
          availability=row['availability']))
result = [records.pop((v['area'],v['bhk'],v['sqft'],v['lakhs'])) for v in original]

pool = [r for r in records.values() if 750<=r['sqft']<=2600 and 40<=r['lakhs']<=280 and r['bath']]
result += random.Random(27).sample(pool,380)
path.write_text(json.dumps(result,ensure_ascii=False)+'\n')
