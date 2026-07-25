import { useState, useEffect, type ChangeEvent } from 'react';
import { supabase } from './supabase';
import './App.css';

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
      const fisiereCuUrl = data.map((fisier: any) => {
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

    for (let i = 0; i < fisiereSelectate.length; i++) {
      const fisier = fisiereSelectate[i];
      const numeUnic = `${Date.now()}-${Math.random()
        .toString(36)
        .substring(2, 9)}-${fisier.name}`;

      // Salvează fișierele direct în folderul definit în baza de date
      const { error } = await supabase.storage
        .from('amintiri')
        .upload(`${eveniment.folder_bucket}/${numeUnic}`, fisier);

      if (error) {
        alert(
          `A apărut o eroare la încărcarea fișierului ${fisier.name}: ${error.message}`
        );
        setSeIncarca(false);
        return;
      }
    }

    alert('Amintirile tale au fost încărcate cu succes! ✨');
    setFisiereSelectate([]);
    setSeIncarca(false);
    incarcaGaleria(eveniment.folder_bucket);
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
            {/*<h1>Captured</h1> */}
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
          {/*<h1>Captured</h1>*/}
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