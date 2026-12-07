// AŞAĞIDA — hikâye. Yeni bölüm eklemek için listenin sonuna bir tane daha yaz.
//
//   s.say('yazı')        altyazı yazar, okunana kadar bekler
//   s.wait(saniye)       bekler
//   s.dread(0..1)        gerilim: yazı yoğunluğu, yüzler, kalp atışı
//   s.sound(ad)          knock, footsteps, creak, murmur, musicBox, whisper, breath, strings
//   s.show(ad, ayar)     guest, eye, sigil, tv  (ayar: x, y 0..1, size, time, close)
//   s.find(ad, yazı)     poster, ledger, drawing, tv: fenerle bulunana kadar bekler
//   s.still(saniye)      KIPIRDAMA; kıpırdarsan yakalanırsın
//   s.scare()            sessizlik ve jumpscare
//   s.name               oyuncunun adı (Türkçe ek bozulmasın diye adın sonuna ek getirme)
const NEXT_TITLE = 'BÖLÜM 4 — ZEMİN YOK'; // henüz yazılmadı

const EPISODES = [
  {
    name: 'KAPI',
    async play(s) {
      s.dread(0.12);
      await s.say('17 Kasım. Bodrumda daha önce olmayan bir kapı buldum.');
      s.sound('creak');
      await s.say('Arkasında bir merdiven var. Sadece aşağı iniyor.');
      await s.say(`Adım ${s.name}. Bunu okuyorsan ben geri dönemedim.`);
      s.dread(0.3);
      await s.find('poster', 'Karanlıkta bir şey asılı. Fenerle bul.');
      await s.say('O afiş ben inmeden önce de oradaydı.');
      s.sound('footsteps');
      await s.say('Basamakları sayıyordum. Yüzden sonra bıraktım.');
      await s.say('Çünkü aşağıdan biri benimle birlikte sayıyordu.');
      s.dread(0.55);
      s.show('guest', { x: 0.78, size: 0.62, time: 9 });
      await s.wait(2);
      await s.say('Gördün mü? Tavana sığmıyor. O yüzden boynu eğik.');
      await s.say('Ona Misafir diyorum. Çünkü hep kapıyı çalarak geliyor.');
      s.sound('knock');
      await s.wait(2.5);
      await s.still(6);
      s.dread(0.8);
      await s.say('Gitti sandım.');
      await s.scare();
    },
  },
  {
    name: 'GÖZ',
    async play(s) {
      s.dread(0.2);
      await s.say('İki kat aşağıdayım. Ya da iki yüz.');
      s.show('eye', { x: 0.5, y: 0.4, size: 0.34, time: 11 });
      await s.say('Duvarlarda hep aynı işaret: bir üçgen, içinde bir göz.');
      await s.say('Nereye gitsem bana dönüyor. Sana da.');
      await s.wait(2);
      s.dread(0.4);
      await s.find('ledger', 'Kapıcının defteri burada bir yerde. Fenerle bul.');
      await s.say('Her satırda bir isim. Her isim aşağı inmiş.');
      await s.say('Kendilerine Bekçiler diyorlar. Misafir aç kalırsa yukarı çıkıyormuş.');
      await s.say('Son satırı okudun mu?');
      s.dread(0.6);
      s.show('sigil', { x: 0.5, y: 0.5, size: 0.9, time: 12 });
      s.sound('murmur');
      await s.say('Merdivenin tepesindeler. Bir şeyler mırıldanıyorlar.');
      s.sound('murmur');
      await s.say('Göz açık olduğu sürece Misafir uyuyor.');
      s.show('eye', { x: 0.5, y: 0.38, size: 0.3, time: 6, close: true });
      await s.wait(6);
      await s.say('Göz kapandı.');
      for (const [x, size] of [[0.15, 0.4], [0.72, 0.65], [0.4, 0.98]]) {
        s.sound('footsteps');
        s.show('guest', { x, size, time: 2.6 });
        await s.wait(3.4);
      }
      await s.still(7);
      s.dread(0.9);
      await s.say('Yanında nefes alan ben değilim.');
      await s.scare();
    },
  },
  {
    name: 'MİSAFİR',
    async play(s) {
      s.dread(0.3);
      await s.say('Burada bir televizyon çalışıyor. Fişi takılı değil.');
      await s.find('tv', 'Fenerle ekranı bul.');
      await s.say('Yayında ben varım. Arkamdan çekilmiş.');
      await s.say('Arkamda biri duruyor.');
      s.dread(0.5);
      await s.find('drawing', 'Yerde bir çocuk resmi var.');
      await s.say('Altındaki benim el yazım. Çizdiğimi hatırlamıyorum.');
      s.sound('musicBox');
      await s.wait(3);
      await s.say('Annem bu şarkıyı söylerdi.');
      await s.say('Annem hiç şarkı söylemezdi.');
      s.dread(0.75);
      s.sound('knock');
      await s.wait(2);
      s.sound('knock');
      await s.say('Üç kere çaldı. Sakın açma.');
      await s.still(8);
      s.show('eye', { x: 0.5, y: 0.4, size: 0.42, time: 14 });
      await s.say('Sana bir şey itiraf etmem lazım.');
      await s.say(`Bunları yazan sen değilsin, ${s.name}.`);
      await s.say('Yazını taklit etmeyi çok önce öğrendim.');
      s.dread(1);
      await s.say('Birinin aşağıda kalması gerekiyordu. Sen kendi ayağınla geldin.');
      await s.scare();
    },
  },
];
