import { useState, useEffect, type ChangeEvent } from 'react';
import imageCompression from 'browser-image-compression';
import { supabase } from './supabase';
import './App.css';

import { Swiper, SwiperSlide } from 'swiper/react';
import { Navigation, Pagination } from 'swiper/modules';

// Stilurile necesare pentru Swiper
import 'swiper/css';
import 'swiper/css/navigation';
import 'swiper/css/pagination';

function App() {
  const [fisiereSelectate, setFisiereSelectate] = useState<File[]>([]);
  const [galerie, setGalerie] = useState<any[]>([]);
  const [seIncarca, setSeIncarca] = useState(false);
  const [incarcareEveniment, setIncarcareEveniment] = useState(true);

  // Stare pentru imaginea mărită
  const [mediaSelectat, setMediaSelectat] = useState<any | null>(null);

  // Datele evenimentului venite din baza de date
  const [eveniment, setEveniment] = useState<any | null>(null);
  const [eroare, setEroare] = useState<string | null>(null);

  useEffect(() => {
    const parametriUrl = new URLSearchParams(window.location.search);
    const id = parametriUrl.get('id');

    if (!id) {
      setEroare("Se pare că lipsește codul evenimentului.");
      setIncarcareEveniment(false);
      return;
    }

    // Preluăm datele profi direct din tabelul Supabase
    const preiaDetaliiEveniment = async () => {
      try {
        const { data, error } = await supabase
          .from('evenimente')
          .select('*')
          .eq('slug', id)
          .single();

        if (error || !data) {
          setEroare("Evenimentul nu a fost găsit. Verificați link-ul.");
        } else {
          setEveniment(data);
          // Încărcăm galeria folosind folderul specific salvat în baza de date
          incarcaGaleria(data.folder_bucket);
        }
      } catch (err) {
        setEroare("Eroare la conectarea cu baza de date.");
      } finally {
        setIncarcareEveniment(false);
      }
    };

    preiaDetaliiEveniment();
  }, []);

  const incarcaGaleria = async (folderBucket: string) => {
    // Folosește bucket-ul tău existent 'amintiri', dar intră în folderul specific
    const { data, error } = await supabase.storage.from('amintiri').list(folderBucket);

    if (error) {
      console.error('Eroare la încărcarea galeriei:', error);
      return;
    }

    if (data) {
      // Filtram fisierele de sistem/ascunse pentru a preveni căsuțele albe goale
      const fisiereValide = data.filter(
        (item: any) => !item.name.startsWith('.') && item.name !== '.emptyFolderPlaceholder'
      );

      const fisiereCuUrl = fisiereValide.map((fisier: any) => {
        const { data: urlData } = supabase.storage
          .from('amintiri')
          .getPublicUrl(`${folderBucket}/${fisier.name}`);
        return {
          nume: fisier.name,
          url: urlData.publicUrl,
          tip: fisier.name
            .toLowerCase()
            .match(/\.(mp4|mov|avi|quicktime|webm)$/)
            ? 'video'
            : 'imagine',
        };
      });
      setGalerie(fisiereCuUrl);
    }
  };

  const gestionareSelectie = (eveniment: ChangeEvent<HTMLInputElement>) => {
    if (eveniment.target.files) {
      const fisiere = Array.from(eveniment.target.files);
      setFisiereSelectate(fisiere);
    }
  };

  const incarcaFisiere = async () => {
    if (fisiereSelectate.length === 0) {
      alert('Te rog să alegi măcar o poză sau un video!');
      return;
    }

    if (!eveniment) return;

    setSeIncarca(true);

    try {
      // Opțiuni de comprimare: micșorează fișierul la ~1MB fără pierdere vizibilă de calitate
      const optiuniComprimare = {
        maxSizeMB: 1,
        maxWidthOrHeight: 2048,
        useWebWorker: true,
      };

      // Comprimăm și trimitem toate fișierele simultan (în paralel)
      const promisiuniIncarcare = fisiereSelectate.map(async (fisier) => {
        let fisierDeIncarcat = fisier;

        // Comprimăm doar pozele (videoclipurile rămân la fel)
        if (fisier.type.startsWith('image/')) {
          try {
            fisierDeIncarcat = await imageCompression(fisier, optiuniComprimare);
          } catch (e) {
            console.error('A apărut o eroare la comprimare, se trimite originalul:', e);
          }
        }

        const numeUnic = `${Date.now()}-${Math.random()
          .toString(36)
          .substring(2, 9)}-${fisier.name}`;

        return supabase.storage
          .from('amintiri')
          .upload(`${eveniment.folder_bucket}/${numeUnic}`, fisierDeIncarcat);
      });

      const rezultate = await Promise.all(promisiuniIncarcare);
      const eroareAparuta = rezultate.find((res) => res.error);

      if (eroareAparuta && eroareAparuta.error) {
        alert(`A apărut o eroare la încărcare: ${eroareAparuta.error.message}`);
      } else {
        alert('Amintirile tale au fost încărcate cu succes! ✨');
      }
    } catch (err) {
      alert('A apărut o eroare la încărcare. Te rugăm să încerci din nou.');
    } finally {
      setFisiereSelectate([]);
      setSeIncarca(false);
      incarcaGaleria(eveniment.folder_bucket);
    }
  };

  // Ecran de încărcare inițială
  if (incarcareEveniment) {
    return <div style={{ textAlign: 'center', marginTop: '100px', fontFamily: 'sans-serif', color: '#666' }}>Se încarcă magia... ✨</div>;
  }

  // Ecran de eroare (dacă lipsește id-ul sau nu există în baza de date)
  if (eroare) {
    return (
      <div className="container-aplicatie">
        <div className="decoratiuni-fundal">
          <span className="element e1">🌸</span>
          <span className="element e2">✨</span>
          <span className="element e3">🤍</span>
          <span className="element e4">🌸</span>
          <span className="element e5">✨</span>
          <span className="element e6">🤍</span>
        </div>
        <div className="continut-principal">
          <header className="antet">
            <p>{eroare}</p>
          </header>
          <p style={{ textAlign: 'center', lineHeight: '1.6' }}>
            Te rugăm să scanezi codul QR de pe masă sau să folosești link-ul
            complet primit de la organizatori.
          </p>
          <footer className="subsol-aplicatie">
            <p>by Event Memories</p>
          </footer>
        </div>
      </div>
    );
  }

  // Ecranul principal, activ DOAR dacă evenimentul a fost găsit cu succes
  return (
    <div className="container-aplicatie">
      <div className="decoratiuni-fundal">
        <span className="element e1">🌸</span>
        <span className="element e2">✨</span>
        <span className="element e3">🤍</span>
        <span className="element e4">🌸</span>
        <span className="element e5">✨</span>
        <span className="element e6">🤍</span>
      </div>

      <div className="continut-principal">
        <header className="antet">
          <p className="mesaj-bun-venit">
            Fii fotograful nostru secret! Surprinde magia și lasă-ne amintiri de
            neuitat de la evenimentul nostru.
          </p>

          <div className="detalii-mirilor">
            {/* Se încarcă dinamic numele din baza de date */}
            <h2 className="nume-evidentiat">{eveniment.nume}</h2>
            <p className="data-eveniment">{eveniment.data}</p>
          </div>
        </header>

        <main>
          <section className="sectiune-incarcare">
            <label htmlFor="upload-fisiere" className="buton-selectie">
              {fisiereSelectate.length > 0
                ? 'Schimbă selecția 📸'
                : 'Alege Poze & Video 📸'}
            </label>
            <input
              id="upload-fisiere"
              type="file"
              accept="image/*, video/*"
              multiple
              onChange={gestionareSelectie}
              className="input-ascuns"
              disabled={seIncarca}
            />

            {fisiereSelectate.length > 0 && (
              <p className="text-fisiere-alese">
                Ai selectat {fisiereSelectate.length} amintiri.
              </p>
            )}

            <button
              onClick={incarcaFisiere}
              className="buton-incarcare"
              disabled={seIncarca}
            >
              {seIncarca ? 'Se încarcă... ☁️' : 'Încarcă Amintirile ✨'}
            </button>
          </section>

          <div className="separator"></div>

          {/* Secțiunea Galerie cu Swiper Carousel */}
          <section className="sectiune-galerie" style={{ width: '100%', padding: '20px 0' }}>
            <h2 style={{ textAlign: 'center', marginBottom: '20px', color: '#4a4a4a' }}>
              Amintiri adăugate ✨
            </h2>

            {galerie.length === 0 ? (
              <p className="mesaj-gol" style={{ textAlign: 'center', color: '#888' }}>
                Încă nu a fost adăugată nicio amintire.
                <br />
                Fii tu primul! 📸
              </p>
            ) : (
              <Swiper
                modules={[Navigation, Pagination]}
                spaceBetween={15}
                slidesPerView={1.2}
                centeredSlides={true}
                loop={galerie.length > 2}
                pagination={{ clickable: true }}
                navigation={true}
                style={{ paddingBottom: '40px' }}
              >
                {galerie.map((item, index) => (
                  <SwiperSlide key={index}>
                    <div
                      className="element-galerie"
                      onClick={() => setMediaSelectat(item)}
                      style={{
                        cursor: 'pointer',
                        borderRadius: '16px',
                        overflow: 'hidden',
                        boxShadow: '0 4px 15px rgba(0,0,0,0.1)',
                        background: '#fff',
                        height: '350px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {item.tip === 'video' ? (
                        <video
                          src={item.url}
                          className="media-confectie"
                          controls
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                      ) : (
                        <img
                          src={item.url}
                          alt="Amintire"
                          className="media-confectie"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                          }}
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                      )}
                    </div>
                  </SwiperSlide>
                ))}
              </Swiper>
            )}
          </section>
        </main>

        <footer className="subsol-aplicatie">
          <p>by Event Memories</p>
        </footer>
      </div>

      {/* Fereastra Modală (Lightbox) pentru vizualizare completă */}
      {mediaSelectat && (
        <div className="modal-zoom" onClick={() => setMediaSelectat(null)}>
          <button
            className="buton-inchidere-modal"
            onClick={() => setMediaSelectat(null)}
          >
            ✕
          </button>
          <div className="continut-modal" onClick={(e) => e.stopPropagation()}>
            {mediaSelectat.tip === 'video' ? (
              <video
                src={mediaSelectat.url}
                controls
                autoPlay
                className="media-zoomata"
              />
            ) : (
              <img
                src={mediaSelectat.url}
                alt="Amintire completă"
                className="media-zoomata"
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default App;