import { useState, useEffect, type ChangeEvent } from 'react';
import imageCompression from 'browser-image-compression';
import { supabase } from './supabase';
import './App.css';

function App() {
  const [fisiereSelectate, setFisiereSelectate] = useState<File[]>([]);
  const [galerie, setGalerie] = useState<any[]>([]);
  const [seIncarca, setSeIncarca] = useState(false);
  const [incarcareEveniment, setIncarcareEveniment] = useState(true);

  // Stare pentru imaginea/video-ul mărit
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
    // Cerem până la 1000 de fișiere, ordonate cu cele mai noi primele
    const { data, error } = await supabase.storage.from('amintiri').list(folderBucket, {
      limit: 1000,
      sortBy: { column: 'created_at', order: 'desc' }
    });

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
      // Optiuni de comprimare: reducem pozele la ~1MB pentru upload fulger
      const optiuniComprimare = {
        maxSizeMB: 1,
        maxWidthOrHeight: 2048,
        useWebWorker: true,
      };

      // Incarcare simultana (in paralel)
      const promisiuniIncarcare = fisiereSelectate.map(async (fisier) => {
        let fisierDeIncarcat = fisier;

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

  if (incarcareEveniment) {
    return <div style={{ textAlign: 'center', marginTop: '100px', fontFamily: 'sans-serif', color: '#666' }}>Se încarcă magia... ✨</div>;
  }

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
          <p style={{ fontSize: '0.85rem', marginTop: '6px', opacity: 0.85 }}>
            contact:{' '}
            <a
              href="https://wa.me/40745228312?text=Buna%20ziua!%20Va%20contactez%20in%20legatura%20cu%20aplicatia%20pentru%20eveniment."
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: 'inherit', textDecoration: 'underline', cursor: 'pointer' }}
            >
              0745.228.312
            </a>
          </p>
        </footer>
        </div>
      </div>
    );
  }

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

          <section className="sectiune-galerie">
            <h2>Amintiri adăugate</h2>
            <div className="grid-galerie">
              {galerie.length === 0 ? (
                <p className="mesaj-gol">
                  Încă nu a fost adăugată nicio amintire.
                  <br />
                  Fii tu primul!
                </p>
              ) : (
                <div className="galerie-media">
                  {galerie.map((item, index) => (
                    <div
                      key={index}
                      className="element-galerie"
                      onClick={() => setMediaSelectat(item)}
                      style={{ cursor: 'pointer' }}
                    >
                      {item.tip === 'video' ? (
                        <video src={item.url} className="media-confectie" />
                      ) : (
                        <img
                          src={item.url}
                          alt="Amintire"
                          className="media-confectie"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                          }}
                        />
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </main>

        <footer className="subsol-aplicatie">
          <p>by Event Memories</p>
          <p style={{ fontSize: '0.85rem', marginTop: '6px', opacity: 0.85 }}>
            contact:{' '}
            <a
              href="https://wa.me/40745228312?text=Buna%20ziua!%20Va%20contactez%20in%20legatura%20cu%20aplicatia%20pentru%20eveniment."
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: 'inherit', textDecoration: 'underline', cursor: 'pointer' }}
            >
              0745.228.312
            </a>
          </p>
        </footer>
      </div>

      {/* Fereastra Modală (Lightbox simplu & rapid) */}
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