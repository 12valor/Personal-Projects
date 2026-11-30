"use client";

import { ChevronLeft, ChevronRight, Star } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Card } from "./ui/card";
import styles from "./Testimonials.module.css";


// Adapted from Shadcnblocks Testimonial 9 for this portfolio.
// https://www.shadcnblocks.com/block/testimonial9
// Registry license: https://www.shadcnblocks.com/license
const source = "https://8k-iot-solutions.vercel.app/#testimonials";

const testimonials = [
  { name: "T.J.", role: "Researcher", rating: 4, summary: "Their website worked across screen sizes and closely matched the prototype." },
  { name: "A.M.", role: "Student", rating: 5, summary: "They were happy with the quality of the work and felt they could trust the team." },
  { name: "I.D.", role: "Student", rating: 5, summary: "The team was easy to talk to and worked quickly." },
  { name: "J.D.", role: "Researcher", rating: 4, summary: "The process was straightforward, with regular updates in the group chat." },
  { name: "V.B.", role: "Researcher", rating: 5, summary: "Everything in their system worked, and they thanked the team." },
  { name: "J.F.", role: "Researcher", rating: 3, summary: "The team accommodated their requests." },
];

export default function Testimonials() {
  const track = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });

  useEffect(() => {
    const row = track.current;
    if (!row) return;
    function update() {
      if (!row) return;
      const start = row.scrollLeft <= 1;
      const end = row.scrollLeft >= row.scrollWidth - row.clientWidth - 1;
      setEdges((current) => current.start === start && current.end === end ? current : { start, end });
    }
    const observer = new ResizeObserver(update);
    observer.observe(row);
    row.addEventListener("scroll", update, { passive: true });
    return () => {
      row.removeEventListener("scroll", update);
      observer.disconnect();
    };
  }, []);

  function move(direction: -1 | 1) {
    const row = track.current;
    if (!row || (direction < 0 ? edges.start : edges.end)) return;
    const [first, second] = Array.from(row.children);
    if (!second) return;
    const step = second.getBoundingClientRect().left - first.getBoundingClientRect().left;
    row.scrollBy({ left: direction * step });
  }


  return (
    <section id="testimonials" aria-labelledby="testimonials-heading" className="scroll-mt-20 px-4 pb-16 pt-12 sm:px-6 sm:pb-24 md:pt-16">
      <div className="mx-auto max-w-6xl">
        <div className="mx-auto max-w-xl text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">Testimonials</p>
          <h2 id="testimonials-heading" className="mt-3 text-balance text-4xl font-medium leading-none tracking-tighter sm:text-5xl md:text-6xl">
            What 8K IoT clients say
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground sm:text-base">
            English summaries of feedback published by{" "}
            <a href={source} className="font-medium text-foreground underline underline-offset-4">
              8K IoT Solutions
            </a>.
          </p>
        </div>

        <div className={styles.reviewRail}>
          <div className="mb-3 flex justify-end gap-2">
            <button type="button" aria-label="Previous reviews" aria-controls="testimonial-track" aria-disabled={edges.start} onClick={() => move(-1)} className={styles.arrow}>
              <ChevronLeft size={17} aria-hidden="true" />
            </button>
            <button type="button" aria-label="Next reviews" aria-controls="testimonial-track" aria-disabled={edges.end} onClick={() => move(1)} className={styles.arrow}>
              <ChevronRight size={17} aria-hidden="true" />
            </button>
          </div>
          <div id="testimonial-track" ref={track} tabIndex={0} role="group" aria-label="Scroll through client reviews" className={`${styles.track} no-scrollbar`}>
          {testimonials.map(({ name, role, rating, summary }) => (
            <article key={name} aria-label={`Feedback from ${name}`}>
              <Card className="flex h-full flex-col rounded-2xl border-border bg-card p-5 shadow-none sm:p-6">
                <div className="flex gap-0.5">
                  <span className="sr-only">{rating} out of 5 stars</span>
                  {Array.from({ length: 5 }, (_, index) => (
                    <Star key={index} aria-hidden="true" className={index < rating ? "size-3.5 fill-foreground text-foreground" : "size-3.5 text-muted-foreground"} />
                  ))}
                </div>
                <p className="mb-5 mt-4 text-base leading-relaxed text-foreground">{summary}</p>
                <footer className="mt-auto flex items-center gap-3">
                  <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-muted text-xs font-semibold text-foreground">
                    {name.replaceAll(".", "")}
                  </span>
                  <div className="text-sm">
                    <p className="font-medium text-foreground">{name}</p>
                    <p className="text-muted-foreground">{role}</p>
                  </div>
                </footer>
              </Card>
            </article>
          ))}
          </div>
        </div>
      </div>
    </section>
  );
}
