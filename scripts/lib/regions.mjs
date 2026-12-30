// 전국 시군구. 코드는 행정표준코드관리시스템(code.go.kr)에서 2026-12-30에 확인했고, 실거래가 응답의 구 이름과도 맞춰 봤다.
// 한 줄: 주소에 쓰는 이름 | 시군구 | 코드 | 흔히 부르는 이름 | GenRank가 따로 재는 지역
// GenRank가 그 시군구를 따로 재지 않으면 시·도 전체 값(genrank)을 쓰고 화면에 그렇게 적는다.
const TABLE = {
  서울: { slug: 'seoul', rows: `
jongno|종로구|11110|종로|seoul-jongno
jung|중구|11140|을지로|seoul-jung
yongsan|용산구|11170|용산|seoul-yongsan
seongdong|성동구|11200|성수|seoul-seongdong
gwangjin|광진구|11215|건대|seoul-gwangjin
dongdaemun|동대문구|11230|청량리|seoul-dongdaemun
jungnang|중랑구|11260|중랑|seoul-jungnang
seongbuk|성북구|11290|성북|seoul-seongbuk
gangbuk|강북구|11305|수유|seoul-gangbuk
dobong|도봉구|11320|도봉|seoul-dobong
nowon|노원구|11350|노원|seoul-nowon
eunpyeong|은평구|11380|은평|seoul-eunpyeong
seodaemun|서대문구|11410|신촌|seoul-seodaemun
mapo|마포구|11440|마포|seoul-mapo
yangcheon|양천구|11470|목동|seoul-yangcheon
gangseo|강서구|11500|강서|seoul-gangseo
guro|구로구|11530|구로|seoul-guro
geumcheon|금천구|11545|가산|seoul-geumcheon
yeongdeungpo|영등포구|11560|영등포|seoul-yeongdeungpo
dongjak|동작구|11590|사당|seoul-dongjak
gwanak|관악구|11620|신림|seoul-gwanak
seocho|서초구|11650|서초|seoul-seocho
gangnam|강남구|11680|강남|seoul-gangnam
songpa|송파구|11710|송파|seoul-songpa
gangdong|강동구|11740|강동|seoul-gangdong` },
  부산: { slug: 'busan', genrank: 'busan', rows: `
jung|중구|26110
seo|서구|26140
dong|동구|26170
yeongdo|영도구|26200
busanjin|부산진구|26230|서면|busan-seomyeon
dongnae|동래구|26260
nam|남구|26290
buk|북구|26320
haeundae|해운대구|26350||busan-haeundae
saha|사하구|26380
geumjeong|금정구|26410
gangseo|강서구|26440
yeonje|연제구|26470
suyeong|수영구|26500
sasang|사상구|26530
gijang|기장군|26710` },
  대구: { slug: 'daegu', genrank: 'daegu', rows: `
jung|중구|27110
dong|동구|27140
seo|서구|27170
nam|남구|27200
buk|북구|27230
suseong|수성구|27260||daegu-suseong
dalseo|달서구|27290
dalseong|달성군|27710
gunwi|군위군|27720` },
  인천: { slug: 'incheon', genrank: 'incheon', rows: `
jemulpo|제물포구|28125
yeongjong|영종구|28155
michuhol|미추홀구|28177
yeonsu|연수구|28185|송도|incheon-songdo
namdong|남동구|28200
bupyeong|부평구|28237||incheon-bupyeong
gyeyang|계양구|28245
seohae|서해구|28275
geomdan|검단구|28290
ganghwa|강화군|28710
ongjin|옹진군|28720` },
  대전: { slug: 'daejeon', genrank: 'daejeon', rows: `
dong|동구|30110
jung|중구|30140
seo|서구|30170|둔산|daejeon-dunsan
yuseong|유성구|30200
daedeok|대덕구|30230` },
  울산: { slug: 'ulsan', genrank: 'ulsan', rows: `
jung|중구|31110
nam|남구|31140
dong|동구|31170
buk|북구|31200
ulju|울주군|31710` },
  세종: { slug: 'sejong', genrank: 'sejong', rows: `
city|세종시|36110||sejong` },
  경기: { slug: 'gg', rows: `
suwon-jangan|수원시 장안구|41111||gg-suwon
suwon-gwonseon|수원시 권선구|41113||gg-suwon
suwon-paldal|수원시 팔달구|41115||gg-suwon
suwon-yeongtong|수원시 영통구|41117||gg-suwon
seongnam-sujeong|성남시 수정구|41131
seongnam-jungwon|성남시 중원구|41133
seongnam-bundang|성남시 분당구|41135||gg-bundang
uijeongbu|의정부시|41150||gg-uijeongbu
anyang-manan|안양시 만안구|41171
anyang-dongan|안양시 동안구|41173|평촌|gg-anyang
bucheon-wonmi|부천시 원미구|41192||gg-bucheon
bucheon-sosa|부천시 소사구|41194||gg-bucheon
bucheon-ojeong|부천시 오정구|41196||gg-bucheon
gwangmyeong|광명시|41210||gg-gwangmyeong
pyeongtaek|평택시|41220||gg-pyeongtaek
dongducheon|동두천시|41250
ansan-sangnok|안산시 상록구|41271||gg-ansan
ansan-danwon|안산시 단원구|41273||gg-ansan
goyang-deogyang|고양시 덕양구|41281||gg-ilsan
goyang-ilsandong|고양시 일산동구|41285||gg-ilsan
goyang-ilsanseo|고양시 일산서구|41287||gg-ilsan
gwacheon|과천시|41290
guri|구리시|41310||gg-guri
namyangju|남양주시|41360||gg-namyangju
osan|오산시|41370
siheung|시흥시|41390||gg-siheung
gunpo|군포시|41410|산본|gg-gunpo
uiwang|의왕시|41430
hanam|하남시|41450||gg-hanam
yongin-cheoin|용인시 처인구|41461||gg-yongin
yongin-giheung|용인시 기흥구|41463||gg-yongin
yongin-suji|용인시 수지구|41465||gg-yongin
paju|파주시|41480||gg-paju
icheon|이천시|41500
anseong|안성시|41550
gimpo|김포시|41570||gg-gimpo
hwaseong-manse|화성시 만세구|41591||gg-dongtan
hwaseong-hyohaeng|화성시 효행구|41593||gg-dongtan
hwaseong-byeongjeom|화성시 병점구|41595||gg-dongtan
hwaseong-dongtan|화성시 동탄구|41597||gg-dongtan
gwangju|광주시|41610
yangju|양주시|41630
pocheon|포천시|41650
yeoju|여주시|41670
yeoncheon|연천군|41800
gapyeong|가평군|41820
yangpyeong|양평군|41830` },
  강원: { slug: 'gangwon', rows: `
chuncheon|춘천시|51110||chuncheon
wonju|원주시|51130||wonju
gangneung|강릉시|51150||gangneung
donghae|동해시|51170
taebaek|태백시|51190
sokcho|속초시|51210
samcheok|삼척시|51230
hongcheon|홍천군|51720
hoengseong|횡성군|51730
yeongwol|영월군|51750
pyeongchang|평창군|51760
jeongseon|정선군|51770
cheorwon|철원군|51780
hwacheon|화천군|51790
yanggu|양구군|51800
inje|인제군|51810
goseong|고성군|51820
yangyang|양양군|51830` },
  충북: { slug: 'chungbuk', rows: `
cheongju-sangdang|청주시 상당구|43111||cheongju
cheongju-seowon|청주시 서원구|43112||cheongju
cheongju-heungdeok|청주시 흥덕구|43113||cheongju
cheongju-cheongwon|청주시 청원구|43114||cheongju
chungju|충주시|43130
jecheon|제천시|43150
boeun|보은군|43720
okcheon|옥천군|43730
yeongdong|영동군|43740
jeungpyeong|증평군|43745
jincheon|진천군|43750
goesan|괴산군|43760
eumseong|음성군|43770
danyang|단양군|43800` },
  충남: { slug: 'chungnam', rows: `
cheonan-dongnam|천안시 동남구|44131||cheonan
cheonan-seobuk|천안시 서북구|44133||cheonan
gongju|공주시|44150
boryeong|보령시|44180
asan|아산시|44200||asan
seosan|서산시|44210
nonsan|논산시|44230
gyeryong|계룡시|44250
dangjin|당진시|44270
geumsan|금산군|44710
buyeo|부여군|44760
seocheon|서천군|44770
cheongyang|청양군|44790
hongseong|홍성군|44800
yesan|예산군|44810
taean|태안군|44825` },
  전북: { slug: 'jeonbuk', rows: `
jeonju-wansan|전주시 완산구|52111||jeonju
jeonju-deokjin|전주시 덕진구|52113||jeonju
gunsan|군산시|52130
iksan|익산시|52140||iksan
jeongeup|정읍시|52180
namwon|남원시|52190
gimje|김제시|52210
wanju|완주군|52710
jinan|진안군|52720
muju|무주군|52730
jangsu|장수군|52740
imsil|임실군|52750
sunchang|순창군|52770
gochang|고창군|52790
buan|부안군|52800` },
  전남광주: { slug: 'jngj', rows: `
gwangju-dong|동구|12210|옛 광주 동구|gwangju
gwangju-seo|서구|12240|옛 광주 서구|gwangju-sangmu
gwangju-nam|남구|12270|옛 광주 남구|gwangju
gwangju-buk|북구|12300|옛 광주 북구|gwangju
gwangju-gwangsan|광산구|12330|옛 광주 광산구|gwangju
mokpo|목포시|12110||mokpo
yeosu|여수시|12130||yeosu
suncheon|순천시|12150||suncheon
naju|나주시|12170
gwangyang|광양시|12190
damyang|담양군|12710
gokseong|곡성군|12720
gurye|구례군|12730
goheung|고흥군|12740
boseong|보성군|12750
hwasun|화순군|12760
jangheung|장흥군|12770
gangjin|강진군|12780
haenam|해남군|12790
yeongam|영암군|12800
muan|무안군|12810
hampyeong|함평군|12820
yeonggwang|영광군|12830
jangseong|장성군|12840
wando|완도군|12850
jindo|진도군|12860
sinan|신안군|12870` },
  경북: { slug: 'gyeongbuk', rows: `
pohang-nam|포항시 남구|47111||pohang
pohang-buk|포항시 북구|47113||pohang
gyeongju|경주시|47130
gimcheon|김천시|47150
andong|안동시|47170
gumi|구미시|47190||gumi
yeongju|영주시|47210
yeongcheon|영천시|47230
sangju|상주시|47250
mungyeong|문경시|47280
gyeongsan|경산시|47290
uiseong|의성군|47730
cheongsong|청송군|47750
yeongyang|영양군|47760
yeongdeok|영덕군|47770
cheongdo|청도군|47820
goryeong|고령군|47830
seongju|성주군|47840
chilgok|칠곡군|47850
yecheon|예천군|47900
bonghwa|봉화군|47920
uljin|울진군|47930
ulleung|울릉군|47940` },
  경남: { slug: 'gyeongnam', rows: `
changwon-uichang|창원시 의창구|48121||changwon
changwon-seongsan|창원시 성산구|48123||changwon
changwon-masanhappo|창원시 마산합포구|48125||changwon
changwon-masanhoewon|창원시 마산회원구|48127||changwon
changwon-jinhae|창원시 진해구|48129||changwon
jinju|진주시|48170||jinju
tongyeong|통영시|48220
sacheon|사천시|48240
gimhae|김해시|48250||gimhae
miryang|밀양시|48270
geoje|거제시|48310
yangsan|양산시|48330||yangsan
uiryeong|의령군|48720
haman|함안군|48730
changnyeong|창녕군|48740
goseong|고성군|48820
namhae|남해군|48840
hadong|하동군|48850
sancheong|산청군|48860
hamyang|함양군|48870
geochang|거창군|48880
hapcheon|합천군|48890` },
  제주: { slug: 'jeju', genrank: 'jeju', rows: `
city|제주시|50110
seogwipo|서귀포시|50130` },
};
/** GenRank 값이 시군구 하나가 아니라 더 넓은 곳을 잰 것이면 그 이름. 화면에 "부산 전체"처럼 적는다. */
const WIDE = {
  'gg-suwon': '수원', 'gg-bucheon': '부천', 'gg-ansan': '안산', 'gg-ilsan': '고양', 'gg-yongin': '용인', 'gg-dongtan': '화성', cheongju: '청주', cheonan: '천안',
  jeonju: '전주', pohang: '포항', changwon: '창원', gwangju: '광주',
};

export const SIDOS = Object.keys(TABLE);
/** name: 문장에 쓰는 이름(신림, 부산 해운대구). 서울은 흔히 부르는 이름, 나머지는 시·도를 붙인다. */
export const REGIONS = Object.entries(TABLE).flatMap(([sido, t]) => t.rows.trim().split('\n').map((line) => {
  const [part, gu, code, alias, own] = line.split('|'), genrank = own || t.genrank || null;
  return {
    slug: `${t.slug}-${part}`, sido, gu, code, alias: alias || null,
    name: sido === '서울' ? alias : sido === '세종' ? '세종' : alias?.startsWith('옛 광주') ? `광주 ${gu}` : `${sido} ${gu}`,
    genrank, wide: own ? WIDE[own] ?? null : t.genrank ? sido : null,
  };
}));
