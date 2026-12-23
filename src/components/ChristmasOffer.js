'use client';

import { useEffect, useRef } from 'react';
import Image from 'next/image';
import Ornament from './Ornament';
import { useOfferActive } from '../lib/offer';

const SEEN_KEY = 'xmas-offer-seen';

function OfferPopup() {
  const dialogRef = useRef(null);

  useEffect(() => {
    if (sessionStorage.getItem(SEEN_KEY)) return;
    const timer = setTimeout(() => {
      dialogRef.current?.showModal();
      sessionStorage.setItem(SEEN_KEY, '1');
    }, 1500);
    return () => clearTimeout(timer);
  }, []);

  const close = () => dialogRef.current?.close();

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="offer-popup-title"
      // The dialog has no padding, so a click landing on it directly is on the backdrop
      onClick={(e) => e.target === e.currentTarget && close()}
      className="offer-popup m-auto w-[calc(100vw-2rem)] max-w-lg max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-3xl bg-bark text-cream shadow-[0_40px_80px_-20px_rgba(0,0,0,0.8)]"
    >
      <div className="relative">
        <div className="relative aspect-[2/1] short:hidden">
          <Image
            src="/images/offer/christmas-feast-table.webp"
            alt="Sri Lankan rice and curry in clay bowls with two glasses of beer"
            fill
            sizes="(max-width: 544px) 100vw, 512px"
            className="object-cover"
          />
        </div>

        <div className="px-6 pt-6 pb-7 sm:px-10 sm:pb-9 text-center">
          <p className="font-semibold text-cream/80">Christmas special</p>
          <h2 id="offer-popup-title" className="display mt-2 text-4xl sm:text-5xl text-marigold">
            Free beers for every adult
          </h2>
          <p className="mt-4 text-lg text-cream/85">
            Included with every adult booking.{' '}
            <span className="inline-block">Offer ends 25 December at 11 PM.</span>
          </p>
          <a href="#booking" onClick={close} className="btn mt-6 w-full bg-marigold text-bark hover:bg-cream">
            Reserve your experience
          </a>
          <button
            type="button"
            onClick={close}
            className="mt-2 min-h-11 px-4 font-semibold text-cream/80 underline underline-offset-4 hover:text-cream"
          >
            Maybe later
          </button>
        </div>

        <button
          type="button"
          onClick={close}
          aria-label="Close offer"
          className="absolute top-3 right-3 w-11 h-11 rounded-full flex items-center justify-center bg-bark/80 text-cream hover:bg-bark"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>
    </dialog>
  );
}

export default function ChristmasOffer() {
  const active = useOfferActive();
  if (!active) return null;

  return (
    <>
      <section id="offer" aria-labelledby="offer-title" className="bg-bark text-cream py-16 sm:py-24">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16 items-center">
          <Image
            src="/images/offer/christmas-feast-poster.webp"
            alt="Poster: A Christmas Feast to Remember at Priya Dream Kitchen, with free beers for every adult"
            width={1122}
            height={1402}
            sizes="(max-width: 1024px) 90vw, 480px"
            className="w-full max-w-[480px] h-auto mx-auto rounded-2xl shadow-[0_30px_60px_-25px_rgba(0,0,0,0.9)]"
          />

          <div>
            <h2 id="offer-title" className="display text-4xl sm:text-5xl lg:text-6xl">
              A Christmas feast <em className="text-marigold font-normal">to remember</em>
            </h2>
            <Ornament className="mt-5 text-marigold" />
            <p className="mt-5 text-lg text-cream/85 max-w-lg">
              Celebrate Christmas with authentic Sri Lankan flavours, and the warmth and traditions
              of home cooking.
            </p>

            <div className="mt-8 max-w-lg rounded-2xl bg-accent p-6 sm:p-7">
              <p className="font-serif text-2xl sm:text-3xl leading-tight">Free beers for every adult</p>
              <p className="mt-2 text-cream/90">Included with every adult booking.</p>
            </div>

            <p className="mt-6 font-semibold text-marigold">
              Offer ends 25 December at 11 PM.{' '}
              <span className="inline-block">Limited holiday availability.</span>
            </p>

            <div className="mt-7 flex flex-col sm:flex-row sm:flex-wrap gap-3">
              <a href="#booking" className="btn whitespace-nowrap bg-marigold text-bark hover:bg-cream">
                Reserve your experience
              </a>
              <a
                href={`https://wa.me/94742417308?text=${encodeURIComponent("Hi Priya, I'd like to book the Christmas special with free beers.")}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn whitespace-nowrap border-[1.5px] border-cream/60 hover:bg-cream hover:text-bark"
              >
                Ask on WhatsApp
              </a>
            </div>
          </div>
        </div>
      </section>

      <OfferPopup />
    </>
  );
}
