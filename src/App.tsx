import { useState, useEffect, type ChangeEvent } from 'react';
import { supabase } from './supabase';
import './App.css';

function App() {
  const [fisiereSelectate, setFisiereSelectate] = useState<File[]>([]);
  const [galerie, setGalerie] = useState<any[]>([]);
  const [seIncarca, setSeIncarca] = useState(false);

  // Stare nouă pentru imaginea mărită
  const [mediaSelectat, setMediaSelectat] = useState<any | null>(null);

  const [idEveniment, setIdEveniment] = useState<string | null>(null);
  const [numeEveniment, setNumeEveniment] = useState<string | null>(null);
  const [dataEveniment, setDataEveniment] = useState<string | null>(null);

  useEffect(() => {
    const parametriUrl = new URLSearchParams(window.location.search);
    const id = parametriUrl.get('id');
    setIdEveniment(id);
    setNumeEveniment(parametriUrl.get('nume'));
    setDataEveniment(parametriUrl.get('data'));

    if (id) {
      incarcaGaleria(id);
    }
  }, []);

  const incarcaGaleria = async (idEv: string) => {
    const { data, error } = await supabase.storage.from('amintiri').list(idEv);

    if (error) {
      console.error('Eroare la încărcarea galeriei:', error);
      return;
    }

    if (data) {
      const fisiereCuUrl = data.map((fisier: any) => {
        const { data: urlData } = supabase.storage
          .from('amintiri')
          .getPublicUrl(`${idEv}/${fisier.name}`);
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

    if (!idEveniment) return;

    setSeIncarca(true);

    for (let i = 0; i < fisiereSelectate.length; i++) {
      const fisier = fisiereSelectate[i];
      const numeUnic = `${Date.now()}-${Math.random()
        .toString(36)
        .substring(2, 9)}-${fisier.name}`;

      const { error } = await supabase.storage
        .from('amintiri')
        .upload(`${idEveniment}/${numeUnic}`, fisier);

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
    incarcaGaleria(idEveniment);
  };

  if (!idEveniment) {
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
            <h1>Captured</h1>
            <p>Se pare că lipsește codul evenimentului.</p>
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
          <h1>Captured</h1>
          <p className="mesaj-bun-venit">
            Fii fotograful nostru secret! Surprinde magia și lasă-ne amintiri de
            neuitat de la nunta noastră.
          </p>

          {numeEveniment && (
            <div className="detalii-mirilor">
              <h2 className="nume-evidentiat">{numeEveniment}</h2>
              {dataEveniment && (
                <p className="data-eveniment">{dataEveniment}</p>
              )}
            </div>
          )}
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
                      onClick={() => setMediaSelectat(item)} // Deschide modalul la click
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
