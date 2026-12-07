// DOSYA: ZODIAC — Kaliforniya, 1968-1969. Gerçek ve çözülememiş bir olay.
// Kaynak: https://en.wikipedia.org/wiki/Zodiac_Killer
// Kurbanlar gerçek insanlar: vahşet ayrıntısı yazma, hayatta kalanların adını verme,
// kimseyi şüpheli diye adlandırma. Oyuncuya seslenen kısımlar canlandırmadır.
//
//   s.say('yazı')        altyazı yazar, okunana kadar bekler
//   s.wait(saniye)       bekler
//   s.place(ad)          road, park, booth, desk, lake, city, dark  (görüntü + ortam sesi)
//   s.dread(0..1)        gerilim: yazı yoğunluğu, kalp atışı
//   s.sound(ad)          carArrive, carLeave, carDoor, gravel, phoneRing, phoneBreath, hangUp,
//                        typewriter, paper, siren, foghorn, morse, knock, whisper, horror
//   s.car(true/false)    mekâna farlarıyla bir araba (şehirde taksi) gelir / gider
//   s.show(ad, ayar)     zodiac, symbol  (ayar: x, y 0..1, size, time, torch)
//   s.find(ad, yazı)     map, cipher, door, wanted: fenerle bulunana kadar bekler
//   s.still(saniye)      KIPIRDAMA; kıpırdarsan yakalanırsın
//   s.scare()            sessizlik ve jumpscare
//   s.name               oyuncunun adı (Türkçe ek bozulmasın diye adın sonuna ek getirme)
const NEXT_TITLE = 'DOSYA HÂLÂ AÇIK';
const TRUE_NOTE = 'Bu olaylar gerçektir. Sana seslenen bölümler, figürün sahnelerdeki görünümleri ve tüm görseller canlandırmadır. Katil hiçbir zaman bulunamadı.';

const EPISODES = [
  {
    name: 'GÖL YOLU',
    where: 'Benicia, Kaliforniya · 20 Aralık 1968',
    async play(s) {
      s.place('road');
      s.dread(0.1);
      await s.say('Birazdan okuyacakların gerçekten yaşandı.');
      await s.say('Şehrin dışında karanlık bir yol: Lake Herman Road.');
      await s.say(`Saat on bire geliyor. ${s.name}, yolun kenarında bekliyorsun.`);
      await s.say('On yedi yaşındaki David Faraday ile on altı yaşındaki Betty Lou Jensen çakıllı bir cebe park etti.');
      s.dread(0.35);
      s.sound('carArrive');
      s.car(true);
      await s.wait(3.5);
      await s.say('Bir araba yaklaştı ve hemen yanlarında durdu.');
      s.sound('carDoor');
      await s.wait(1.2);
      s.sound('gravel');
      await s.wait(2);
      s.dread(0.15);
      s.place('dark');
      await s.say('Dakikalar sonra ikisi de öldürülmüştü.');
      await s.say('Gören kimse yoktu.');
      s.place('road');
      s.dread(0.4);
      await s.find('map', 'Polisin elinde neredeyse hiçbir şey yoktu. Olay yeri krokisini bul.');
      await s.say('Kim olduğunu da, neden yaptığını da bilen yoktu.');
      s.dread(0.65);
      s.sound('gravel');
      s.show('zodiac', { x: 0.2, size: 0.4, time: 7 });
      await s.wait(2);
      await s.say('Altı ay sonra yeniden ortaya çıktı.');
      await s.wait(2.5);
      await s.still(6);
      s.dread(0.85);
      s.sound('carDoor');
      await s.say('Yanındaki kapı açıldı.');
      await s.scare();
    },
  },
  {
    name: 'TELEFON',
    where: 'Vallejo · 4 Temmuz 1969',
    async play(s) {
      s.place('park');
      s.dread(0.2);
      await s.say('4 Temmuz gecesi, gece yarısını biraz geçiyor.');
      await s.say('Yirmi iki yaşındaki Darlene Ferrin ve yanındaki genç adam parkın otoparkında.');
      s.sound('carArrive');
      s.car(true);
      await s.wait(3.5);
      await s.say('Bir araba yanlarına yanaştı.');
      s.sound('carDoor');
      s.dread(0.5);
      s.show('zodiac', { x: 0.36, size: 0.68, time: 8, torch: true });
      await s.wait(1.5);
      await s.say('İnen adam güçlü bir feneri arabanın içine tuttu.');
      await s.wait(3);
      s.dread(0.15);
      s.place('dark');
      await s.say('Darlene o gece hayatını kaybetti. Genç adam ağır yaralı kurtuldu.');
      s.sound('carLeave');
      await s.wait(3);
      s.place('booth');
      s.dread(0.4);
      s.sound('phoneRing');
      await s.wait(3);
      await s.say('Yaklaşık yarım saat sonra Vallejo polisinin telefonu çaldı.');
      s.sound('phoneBreath');
      await s.say('Arayan, çifte cinayet bildirdi ve arabanın yerini tarif etti.');
      await s.say('Geçen aralıktaki gençleri de kendisinin öldürdüğünü söyledi.');
      await s.say('“Hoşça kalın.”');
      s.sound('hangUp');
      await s.wait(3);
      s.place('desk');
      s.sound('typewriter');
      await s.say('1 Ağustos: üç gazeteye üç mektup geldi. Her birinde bir şifrenin üçte biri.');
      s.sound('paper');
      await s.find('cipher', 'Şifreyi bul.');
      await s.say('Bir öğretmen ile eşi şifreyi birkaç günde çözdü. İçinde adı yoktu.');
      s.dread(0.7);
      s.sound('typewriter');
      await s.say('Sonraki mektup şöyle başlıyordu: “Bu Zodiac konuşuyor.”');
      s.place('booth');
      s.sound('phoneRing');
      await s.wait(2.5);
      await s.say(`${s.name}, bu telefon sana çalıyor. Açma.`);
      await s.still(7);
      s.sound('phoneBreath');
      await s.wait(2);
      await s.scare();
    },
  },
  {
    name: 'KUKULETA',
    where: 'Berryessa Gölü · 27 Eylül 1969',
    async play(s) {
      s.place('lake');
      s.dread(0.1);
      await s.say('Güneşli bir cumartesi, akşama doğru. Göl kenarında iki üniversite öğrencisi.');
      await s.say('Cecelia Shepard, yirmi iki yaşında. Arkadaşıyla örtülerinde oturuyorlar.');
      s.dread(0.35);
      s.show('zodiac', { x: 0.88, y: 0.8, size: 0.24, time: 5 });
      await s.wait(1);
      await s.say('Ağaçların arasında biri var.');
      await s.wait(1.5);
      s.dread(0.55);
      s.sound('gravel');
      s.show('zodiac', { x: 0.74, y: 0.88, size: 0.48, time: 6 });
      await s.wait(1);
      await s.say('Başında siyah bir cellat kukuletası. Göz deliklerinin üstünde güneş gözlüğü.');
      await s.wait(1);
      s.sound('gravel');
      s.show('zodiac', { x: 0.62, y: 0.96, size: 0.88, time: 9 });
      await s.wait(1);
      await s.say('Göğsünde beyaz bir işaret: çarpı geçirilmiş bir daire.');
      await s.say('Hapisten kaçtığını, arabalarına ve paralarına ihtiyacı olduğunu söyledi.');
      s.dread(0.15);
      s.place('dark');
      await s.say('Yalan söylüyordu. İkisine de saldırdı.');
      await s.say('Cecelia iki gün sonra hayatını kaybetti. Arkadaşı kurtuldu ve onu anlattı.');
      s.place('lake');
      s.dread(0.4);
      await s.find('door', 'Gitmeden önce arabalarının kapısına bir şeyler yazdı. Bul.');
      await s.say('Aynı işaret. Altında tarihler: 20 Aralık, 4 Temmuz, 27 Eylül.');
      s.dread(0.7);
      s.sound('gravel');
      await s.wait(2);
      await s.say('Ayak sesleri geri dönüyor.');
      await s.still(8);
      s.dread(0.9);
      await s.say(`Bu kez seni gördü, ${s.name}.`);
      await s.scare();
    },
  },
  {
    name: 'TAKSİ',
    where: 'Presidio Heights, San Francisco · 11 Ekim 1969',
    async play(s) {
      s.place('city');
      s.dread(0.2);
      s.sound('foghorn');
      await s.say('San Francisco. Sisli bir cumartesi gecesi.');
      await s.say('Yirmi dokuz yaşındaki taksici Paul Stine bir yolcu aldı.');
      s.sound('carArrive');
      s.car(true);
      await s.wait(3.5);
      await s.say('Yolcu bir sokak daha ilerlemesini istedi.');
      s.dread(0.15);
      s.place('dark');
      await s.say('Paul Stine o takside öldürüldü.');
      s.place('city');
      s.dread(0.45);
      await s.say('Karşı evdeki gençler adamı pencereden gördü ve polisi aradı.');
      s.sound('siren');
      s.show('zodiac', { x: 0.3, size: 0.6, time: 6 });
      await s.wait(5);
      await s.find('wanted', 'Anlattıklarıyla bir robot resim çizildi. Bul.');
      await s.say('Polis onu hiç yakalayamadı.');
      s.place('desk');
      s.sound('morse');
      await s.say('Kasımda 340 sembollük yeni bir şifre gönderdi.');
      await s.say('Çözülmesi elli bir yıl sürdü.');
      s.dread(0.6);
      await s.say('Şöyle başlıyordu: “Umarım beni yakalamaya çalışırken çok eğleniyorsunuzdur.”');
      await s.say('Kim olduğu hâlâ bilinmiyor.');
      s.place('dark');
      s.dread(0.85);
      s.sound('knock');
      await s.wait(2);
      await s.say(`${s.name}, kapını kilitlediğinden emin misin?`);
      await s.still(8);
      s.sound('morse');
      await s.wait(1.5);
      await s.scare();
    },
  },
];
