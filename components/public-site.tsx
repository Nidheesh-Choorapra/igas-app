type Studio = {
  name: string;
  address: string;
  instagram: string;
  email: string;
};

const services = [
  { name: "Makeup", text: "Skin, eyes and colour, finished for the hours you will be seen." },
  { name: "Hair styling", text: "Set, pinned and finished so it holds through the day." },
  { name: "Saree draping", text: "Pleats, pallu and the way the drape moves with you." },
];

const guests = ["Bridal", "Groom", "Guest", "Model shoot"];

export function PublicSite({ studio }: { studio: Studio }) {
  const instagram = studio.instagram ? `https://instagram.com/${studio.instagram}` : "";
  return (
    <div className="site">
      <header className="site-nav">
        <a className="wordmark" href="#top">IGA&apos;S MAKEOVER</a>
        <nav aria-label="Website">
          <a href="#services">Services</a>
          <a href="#studio">The studio</a>
          <a href="#write">Write</a>
        </nav>
      </header>

      <main id="top">
        <section className="site-hero">
          <p className="site-eyebrow"><span />Bridal makeup artistry<span /></p>
          <h1>Grace, made to last</h1>
          <p className="site-lead">Every look begins with a conversation about you, your family and the light you&apos;ll be married in.</p>
          <a className="site-cta" href="#write">Write to us</a>
        </section>

        <section className="site-section" id="services">
          <p className="kick">What we do</p>
          <h2>Makeup, hair and the drape</h2>
          <div className="site-services">
            {services.map((service) => (
              <article key={service.name}>
                <div className="site-arch" aria-hidden="true">
                  <span>{service.name}</span>
                </div>
                <h3>{service.name}</h3>
                <p>{service.text}</p>
              </article>
            ))}
          </div>
          <p className="site-note">Most brides ask for Makeup + Hair + Saree. A booking is quoted for the people, and for each day of work.</p>
        </section>

        <section className="site-band">
          <p className="kick">Who it is for</p>
          <ul>
            {guests.map((guest) => (
              <li key={guest}>{guest}</li>
            ))}
          </ul>
        </section>

        <section className="site-section site-about" id="studio">
          <div>
            <p className="kick">The studio</p>
            <h2>One artist, from the first conversation to the last pin</h2>
            <p>Iga&apos;s Makeover is a bridal studio in Kerala. We sit with you before the day, then arrive ready for the clothes, the light and the people around you.</p>
            {studio.address ? <p className="site-address">{studio.address}</p> : null}
          </div>
        </section>

        <section className="site-section site-write" id="write">
          <p className="kick">A date</p>
          <h2>Write to us</h2>
          <p>Tell us the day, the place and who the look is for. We reply ourselves.</p>
          <div className="site-links">
            {instagram ? <a className="site-cta" href={instagram} rel="noreferrer">Instagram</a> : null}
            {studio.email ? <a className="site-cta site-cta-quiet" href={`mailto:${studio.email}`}>{studio.email}</a> : null}
          </div>
        </section>
      </main>

      <footer className="site-foot">
        <span className="wordmark">{studio.name.toUpperCase()}</span>
        <span>Bridal makeup artistry</span>
      </footer>
    </div>
  );
}
