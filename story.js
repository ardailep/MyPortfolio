// DOSYA 1: HINTERKAIFECK — Bavyera, 1922. Gerçek ve çözülememiş bir olay.
// Kaynak: https://en.wikipedia.org/wiki/Hinterkaifeck_murders
// Kesin olmayan ayrıntılar "anlatılana göre" diye geçer; oyuncuya seslenen
// kısımlar canlandırmadır. Kurbanlar gerçek insanlar: vahşet ayrıntısı yazma.
//
//   s.say('yazı')        altyazı yazar, okunana kadar bekler
//   s.wait(saniye)       bekler
//   s.dread(0..1)        gerilim: yazı yoğunluğu, yüzler, kalp atışı
//   s.sound(ad)          knock, footsteps, creak, murmur, musicBox, whisper, breath, strings
//   s.show(ad, ayar)     stranger, guest, eye  (ayar: x, y 0..1, size, time)
//   s.find(ad, yazı)     newspaper, tracks, school: fenerle bulunana kadar bekler
//   s.still(saniye)      KIPIRDAMA; kıpırdarsan yakalanırsın
//   s.scare()            sessizlik ve jumpscare
//   s.name               oyuncunun adı (Türkçe ek bozulmasın diye adın sonuna ek getirme)
const NEXT_TITLE = 'YENİ DOSYA YAKINDA';
const TRUE_NOTE = 'Bu olay gerçektir. Bazı ayrıntılar tanıkların anlatımına dayanır; sana seslenen bölümler ve görseller canlandırmadır.';

const EPISODES = [
  {
    name: 'İZLER',
    async play(s) {
      s.dread(0.1);
      await s.say('Birazdan okuyacakların gerçekten yaşandı.');
      await s.say('Mart 1922. Almanya, Bavyera. Ormanın kenarında tek başına bir çiftlik: Hinterkaifeck.');
      await s.say(`${s.name}, bu gece o evdesin.`);
      await s.say('Burada beş kişi yaşıyor: Andreas, eşi Cäzilia, kızları Viktoria...');
      await s.say('...ve Viktoria’nın iki çocuğu: yedi yaşındaki Cäzilia ile iki yaşındaki Josef.');
      s.dread(0.3);
      s.sound('creak');
      await s.say('Eski hizmetçi aylar önce ayrıldı. Anlatılana göre tavan arasından sesler duyuyordu.');
      await s.say('Evin perili olduğunu söylüyordu.');
      await s.find('newspaper', 'Andreas evin yakınında bir şey buldu. Fenerle bul.');
      await s.say('Bir Münih gazetesi. Evde kimse almamıştı. Çevrede abone olan da yoktu.');
      await s.say('Sonra evin anahtarlarından biri kayboldu.');
      s.dread(0.5);
      await s.find('tracks', 'Dışarıda taze kar var. Fenerle bak.');
      await s.say('Andreas komşularına anlattı: ayak izleri ormandan geliyor, kilidi kırık bir kapıda bitiyordu.');
      await s.say('Anlatılana göre geri dönen hiç iz yoktu.');
      s.dread(0.7);
      s.sound('footsteps');
      await s.wait(2.5);
      await s.say('O gece tavan arasında ayak sesleri duydular.');
      await s.say('Andreas yukarı çıkıp aradı. Kimseyi bulamadı. Polise de gitmedi.');
      s.sound('creak');
      await s.say('Tahtalar gıcırdıyor. Hemen üstünde.');
      await s.still(6);
      s.dread(0.85);
      await s.say('Yukarıda gerçekten kimse yok muydu?');
      await s.scare();
    },
  },
  {
    name: '31 MART',
    async play(s) {
      s.dread(0.2);
      await s.say('31 Mart 1922, cuma. Öğleden sonra yeni hizmetçi geldi: Maria Baumgartner.');
      await s.say('Kız kardeşi onu bırakıp döndü.');
      await s.say('Maria’nın bu evdeki ilk günüydü.');
      s.sound('musicBox');
      await s.wait(4);
      s.dread(0.45);
      await s.say('Akşam oldu.');
      s.sound('knock');
      s.show('stranger', { x: 0.82, size: 0.4, time: 6 });
      await s.wait(2);
      await s.say('Araştırmacılara göre aile birer birer ahıra çekildi.');
      s.dread(0.15);
      await s.wait(2);
      await s.say('O gece altı kişi öldürüldü.');
      await s.say('Andreas. Cäzilia. Viktoria. Küçük Cäzilia. Josef. Maria.');
      await s.wait(3);
      s.dread(0.55);
      await s.say('Katil ise evden ayrılmadı.');
      for (const [x, size] of [[0.14, 0.45], [0.76, 0.68], [0.42, 0.95]]) {
        s.sound('footsteps');
        s.show('stranger', { x, size, time: 2.6 });
        await s.wait(3.4);
      }
      await s.say(`Evde biri daha olduğunu biliyor, ${s.name}.`);
      await s.still(7);
      s.dread(0.9);
      await s.say('Fenerini söndürdü.');
      await s.scare();
    },
  },
  {
    name: 'ÜÇ GÜN',
    async play(s) {
      s.dread(0.3);
      await s.say('Sonraki günlerde biri o evde yaşamaya devam etti.');
      await s.say('İnekleri besledi. Mutfaktaki ekmeği ve eti yedi. Ocağı yaktı.');
      s.sound('knock');
      await s.wait(2);
      await s.say('1 Nisan: kahve satıcıları kapıyı çaldı. Kimse açmadı.');
      s.dread(0.45);
      await s.find('school', 'Küçük Cäzilia okula gelmedi. Yoklamayı bul.');
      await s.say('Aile pazar ayininde de görülmedi.');
      s.dread(0.65);
      await s.say('2 Nisan gecesi bir usta çiftliğin yanından geçti. Bacadan duman çıkıyordu.');
      s.show('stranger', { x: 0.7, size: 0.8, time: 9 });
      await s.wait(1.5);
      await s.say('Biri feneri adamın yüzüne tuttu. Usta hızla uzaklaştı.');
      await s.wait(2);
      await s.say('4 Nisan: bir tamirci geldi, kimseyi görmeden saatlerce çalışıp gitti.');
      await s.say('Aynı gün komşular içeri girdi ve altısını buldu.');
      s.dread(0.5);
      await s.wait(2);
      s.sound('footsteps');
      await s.say('Fener şimdi sana dönüyor.');
      await s.still(8);
      await s.say('Katil hiçbir zaman bulunamadı.');
      await s.say('Çiftlik yıkıldı. Dosya 1955’te kapatıldı.');
      s.dread(1);
      await s.say(`${s.name}, kapını kilitlediğinden emin misin?`);
      await s.scare();
    },
  },
];
