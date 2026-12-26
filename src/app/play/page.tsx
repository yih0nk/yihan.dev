import type { Metadata } from "next";
import Image from "next/image";

import Live from "@/components/play/Live";
import OnRotation from "@/components/play/OnRotation";
import { TUNES } from "@/components/play/tunes";
import "@/styles/pages.css";

export const metadata: Metadata = {
  title: "Play",
  description: "What Yihan does when not coding: music, badminton, art, photography.",
  alternates: { canonical: "/play" },
};

// the "on repeat" names come from Spotify, so the page is rebuilt at most once an hour
export const revalidate = 3600;

/** Play: one column, each hobby with something to try; the behaviour is in components/play/play. */

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

interface Picture {
  src: string;
  alt: string;
  width: number;
  height: number;
  place?: string;
}

const SKETCHES: Picture[] = [
  { src: "/images/IMG_1630.jpg", alt: "pencil portrait of an older man looking down", width: 1636, height: 2181 },
  { src: "/images/IMG_2089.jpg", alt: "pencil portrait of a woman with long wavy hair, looking to the side", width: 1636, height: 2181 },
  { src: "/images/IMG_9513.jpg", alt: "pencil portrait of a woman with a fringe, looking straight at you", width: 1636, height: 2181 },
];

// `place` is the photo's cell in the grid: two landscapes stacked on the left, two portraits beside them
const PHOTOS: Picture[] = [
  { src: "/images/reel/02.jpg", alt: "a red sun going down behind power lines", width: 1600, height: 1066, place: "l1" },
  { src: "/images/reel/07.jpg", alt: "an orange hot air balloon in a clear blue sky", width: 1067, height: 1600, place: "p1" },
  { src: "/images/reel/04.jpg", alt: "a yellow street with a no parking sign", width: 1066, height: 1600, place: "p2" },
  { src: "/images/reel/09.jpg", alt: "a fruit stand with hand-painted price signs", width: 1600, height: 1067, place: "l2" },
];

/** A picture that opens larger when pressed. */
function Thumb({ picture, sizes }: { picture: Picture; sizes: string }) {
  return (
    <button
      type="button"
      className={picture.place ? `ph ${picture.place}` : "ph"}
      aria-label={`open larger: ${picture.alt}`}
    >
      <Image src={picture.src} alt={picture.alt} width={picture.width} height={picture.height} sizes={sizes} />
    </button>
  );
}

export default function PlayPage() {
  return (
    <Live className="pg">
      <header className="wrap hd">
        <h1>play</h1>
        <p>I write code from 9 to 5 (okay, 9 to 2 AM). Here’s what I do with the other hours.</p>
      </header>

      <div className="wrap tx play">
        <section id="music">
          <h2>music</h2>
          <p>
            Fifteen years of piano, three of tenor sax. Piano is where I learned harmony: chords, voicings, what’s
            actually holding a song up. The sax I’m still bad at, which is most of the fun.
          </p>
          <p>
            I’ll listen to anything. Jazz, rock, indie pop, rap, hip-hop, R&amp;B, soul, classical.
            <OnRotation />
          </p>
          <div className="tunes">
            {TUNES.map((tune, i) => (
              <div key={tune.src} className="tune" data-src={tune.src}>
                <button type="button" className="pl" aria-label={`play tune ${i + 1}`}>
                  <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
                    <path className="a" d="M7 4.5v15l12.5-7.5z" />
                    <path className="b" d="M6.5 5h4v14h-4zM13.5 5h4v14h-4z" />
                  </svg>
                </button>
                <b>tune {i + 1}</b>
                <div
                  className="wv"
                  role="slider"
                  tabIndex={0}
                  aria-label={`where you are in tune ${i + 1}`}
                  aria-valuemin={0}
                  aria-valuemax={tune.seconds}
                  aria-valuenow={0}
                >
                  {tune.peaks.map((peak, n) => (
                    <i key={n} style={{ "--v": peak } as React.CSSProperties} />
                  ))}
                </div>
                <time>{clock(tune.seconds)}</time>
              </div>
            ))}
          </div>
        </section>

        <section id="badminton">
          <h2>badminton</h2>
          <p>
            Seven years. Competed provincially in Ontario, won gold in doubles, and now play recreationally. Which has
            never once stopped me celebrating a good smash like I just won the Olympics at a casual game in the rec
            centre.
          </p>
          <figure className="court">
            <canvas
              id="cs"
              tabIndex={0}
              role="application"
              aria-label="badminton: keep the shuttle up. move the racket with the mouse or the arrow keys"
            />
            <figcaption aria-live="off">
              <b id="n" /> <span id="st">hit the shuttle to start</span>
            </figcaption>
          </figure>
        </section>

        <section id="art">
          <h2>art</h2>
          <p>
            Oil painting and pencil sketching. The oils are all mixing, layering, and waiting for things to dry.
            Sketching is just a pencil. I like both. Unfortunately none of my oil work exists in my camera roll right
            now, so these are all sketches.
          </p>
          <div className="art">
            {SKETCHES.map((sketch) => (
              <Thumb key={sketch.src} picture={sketch} sizes="(max-width: 767px) 58vw, 344px" />
            ))}
          </div>
        </section>

        <section id="photography">
          <h2>photography</h2>
          <p>Mostly on my phone, occasionally on something better. Sunsets, streets, people I like. Nothing with a theme.</p>
          <div className="shots">
            {PHOTOS.map((photo) => (
              <Thumb key={photo.src} picture={photo} sizes="(max-width: 767px) 100vw, 380px" />
            ))}
          </div>
          <p className="ig">
            <a href="https://www.instagram.com/yih0nk/" target="_blank" rel="noopener">
              the rest are on instagram
              <span aria-hidden className="lk-arrow">→</span>
            </a>
          </p>
        </section>

      </div>

      <dialog>
        <button type="button">close</button>
        {/* eslint-disable-next-line @next/next/no-img-element -- filled in when a picture is opened, from that picture's own sizes */}
        <img alt="" />
      </dialog>
    </Live>
  );
}
