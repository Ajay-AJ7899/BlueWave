import { motion } from 'framer-motion';
import {
  ArrowRight,
  BellRing,
  ChevronRight,
  Compass,
  Globe2,
  Layers3,
  MoveRight,
  Orbit,
  Radar,
  Sparkles,
  Waves,
} from 'lucide-react';
import SplineBackdrop from '../components/SplineBackdrop';

const navLinks = [
  { label: 'Platform', href: '#platform' },
  { label: 'Capabilities', href: '#capabilities' },
  { label: 'Showcase', href: '#showcase' },
  { label: 'Proof', href: '#proof' },
];

const featureCards = [
  {
    icon: Orbit,
    title: 'Digital Twin Intelligence',
    description:
      'Unify maritime traffic, ocean conditions, biodiversity context, and AI simulation into one calm command surface.',
  },
  {
    icon: Radar,
    title: 'Predictive Spill Modeling',
    description:
      'Project spread patterns before they escalate, using risk-weighted reasoning built for rapid response teams.',
  },
  {
    icon: Compass,
    title: 'Ship Redirection Logic',
    description:
      'Suggest safer routes around emerging hotspots with explainable operational guidance for every vessel.',
  },
  {
    icon: Layers3,
    title: 'Decision Workflows',
    description:
      'Move from detection to approval, alerts, and action scenarios with elegant workflows that reduce response friction.',
  },
  {
    icon: BellRing,
    title: 'Field Notifications',
    description:
      'Keep agency operators, cleanup teams, and coastal stakeholders informed with timely, location-aware alerts.',
  },
  {
    icon: Globe2,
    title: 'Agency-Ready Visibility',
    description:
      'Share a premium operational view across leadership, analysts, and regional responders without clutter.',
  },
];

const timelineItems = [
  {
    step: '01',
    title: 'Detect',
    detail: 'Satellite, vessel, and field inputs are fused into a live environmental signal layer.',
  },
  {
    step: '02',
    title: 'Predict',
    detail: 'AI models estimate spread, ecological impact, and time-sensitive intervention windows.',
  },
  {
    step: '03',
    title: 'Act',
    detail: 'Scenario comparison identifies the strongest response with clear rationale and alert approval.',
  },
];

const showcaseCards = [
  {
    title: 'Command Surface',
    subtitle: 'Executive overview for live maritime response',
    eyebrow: 'Premium Dashboard',
    description:
      'A calm, layered control experience designed to feel as refined as high-end industrial software, with clear decision framing and polished glass panels.',
    metrics: ['Unified marine layers', 'Alert approvals', 'Live AI recommendations'],
  },
  {
    title: 'EcoPulse Mobile',
    subtitle: 'Citizen and field reporting without friction',
    eyebrow: 'Mobile Companion',
    description:
      'Report incidents with photo, GPS, and severity cues while keeping the interaction lightweight, intuitive, and ready for emergency intake.',
    metrics: ['Photo + GPS capture', 'High-risk notifications', 'Field-safe UI patterns'],
  },
  {
    title: 'Simulation Studio',
    subtitle: 'Explainable comparison across response scenarios',
    eyebrow: 'Decision Engine',
    description:
      'Review impact, speed, efficiency, and recommendation logic inside a visual environment that stays elegant under pressure.',
    metrics: ['Weighted scoring', 'Action ranking', 'Human-readable reasoning'],
  },
];

const testimonials = [
  {
    quote:
      'BioTwin X feels less like software and more like an operational command experience. It gives our team confidence in the first five minutes.',
    name: 'Anika Rao',
    role: 'Regional Marine Response Director',
  },
  {
    quote:
      'The product quality matters. Teams trust the intelligence faster when the interface is this clear, calm, and deliberate.',
    name: 'Julian Mercer',
    role: 'Environmental Systems Architect',
  },
  {
    quote:
      'What stood out was the reasoning layer. We are not just getting a recommendation, we understand why the platform chose it.',
    name: 'Sofia Mendes',
    role: 'Coastal Resilience Program Lead',
  },
];

const fadeUp = {
  initial: { opacity: 0, y: 28 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.25 },
  transition: { duration: 0.7, ease: 'easeOut' },
};

function Surface({ children, className = '' }) {
  return <div className={`glass-surface ${className}`}>{children}</div>;
}

function SectionHeading({ badge, title, description, align = 'left' }) {
  return (
    <div className={align === 'center' ? 'mx-auto max-w-3xl text-center' : 'max-w-2xl'}>
      <p className="section-badge">{badge}</p>
      <h2 className="mt-4 text-3xl font-semibold tracking-[-0.04em] text-slate-950 md:text-5xl">
        {title}
      </h2>
      <p className="mt-5 text-base leading-8 text-slate-600 md:text-lg">{description}</p>
    </div>
  );
}

function LuxeSplineLanding({ onViewWalkthrough }) {
  return (
    <div className="relative min-h-screen overflow-x-hidden text-slate-900">
      <SplineBackdrop />

      <div className="relative z-20">
        <header className="sticky top-0 z-40 px-4 pt-4 sm:px-6 lg:px-8">
          <nav className="mx-auto flex max-w-7xl items-center justify-between rounded-full border border-white/50 bg-white/45 px-4 py-3 shadow-[0_12px_60px_rgba(138,167,214,0.16)] backdrop-blur-2xl sm:px-6">
            <a href="#home" className="flex items-center gap-3 rounded-full focus:outline-none focus:ring-2 focus:ring-sky-400">
              <div className="grid h-11 w-11 place-items-center rounded-full border border-white/70 bg-white/65 shadow-[inset_0_1px_0_rgba(255,255,255,0.88),0_8px_24px_rgba(88,132,209,0.14)]">
                <Waves size={18} className="text-sky-600" />
              </div>
              <div>
                <p className="text-[0.68rem] font-semibold uppercase tracking-[0.42em] text-slate-500">
                  BioTwin X
                </p>
                <p className="text-sm font-semibold text-slate-900">Marine Intelligence</p>
              </div>
            </a>

            <div className="hidden items-center gap-8 lg:flex">
              {navLinks.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  className="text-sm font-medium text-slate-600 transition hover:text-sky-700 focus:outline-none focus:ring-2 focus:ring-sky-400"
                >
                  {link.label}
                </a>
              ))}
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onViewWalkthrough}
                className="hidden rounded-full border border-sky-300/55 bg-[linear-gradient(135deg,rgba(255,255,255,0.92),rgba(225,239,255,0.88))] px-5 py-2.5 text-sm font-semibold text-sky-700 shadow-[0_10px_30px_rgba(73,131,214,0.16)] transition hover:-translate-y-0.5 hover:shadow-[0_18px_40px_rgba(73,131,214,0.2)] sm:inline-flex"
              >
                Book a live walkthrough
              </button>
              <a
                href="#capabilities"
                className="inline-flex rounded-full border border-white/60 bg-white/50 px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-[0_10px_24px_rgba(113,144,194,0.1)] backdrop-blur-xl lg:hidden"
              >
                Explore
              </a>
            </div>
          </nav>
        </header>

        <main id="home">
          <section className="px-4 pb-16 pt-10 sm:px-6 md:pt-16 lg:px-8 lg:pb-24">
            <div className="mx-auto grid max-w-7xl gap-8 lg:grid-cols-[minmax(0,1.1fr)_380px] lg:items-end">
              <motion.div {...fadeUp}>
                <Surface className="hero-panel overflow-hidden rounded-[2rem] p-6 sm:p-8 lg:p-10">
                  <div className="inline-flex items-center gap-2 rounded-full border border-white/65 bg-white/55 px-4 py-2 text-[0.7rem] font-semibold uppercase tracking-[0.3em] text-slate-600 shadow-[inset_0_1px_0_rgba(255,255,255,0.85)]">
                    <Sparkles size={14} className="text-sky-500" />
                    Ambient decision intelligence
                  </div>

                  <h1 className="mt-7 max-w-4xl text-5xl font-semibold tracking-[-0.055em] text-slate-950 sm:text-6xl lg:text-7xl">
                    A luxury-grade control experience for protecting oceans in real time.
                  </h1>

                  <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-600 sm:text-xl">
                    BioTwin X blends live vessel awareness, environmental intelligence, and
                    explainable AI simulation into a soft, cinematic interface that helps agencies
                    decide faster with less noise.
                  </p>

                  <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                    <button type="button" onClick={onViewWalkthrough} className="primary-button">
                      Start strategic review
                      <ArrowRight size={17} />
                    </button>
                    <button type="button" onClick={onViewWalkthrough} className="secondary-button">
                      Explore the product surface
                    </button>
                  </div>

                  <div className="mt-10 grid gap-3 sm:grid-cols-3">
                    {[
                      { value: '94%', label: 'faster triage alignment' },
                      { value: '3x', label: 'clearer action comparison' },
                      { value: '24/7', label: 'response-grade visibility' },
                    ].map((stat) => (
                      <Surface key={stat.label} className="rounded-[1.5rem] p-4">
                        <p className="text-3xl font-semibold tracking-[-0.04em] text-slate-950">
                          {stat.value}
                        </p>
                        <p className="mt-2 text-sm text-slate-500">{stat.label}</p>
                      </Surface>
                    ))}
                  </div>
                </Surface>
              </motion.div>

              <motion.div
                {...fadeUp}
                transition={{ ...fadeUp.transition, delay: 0.12 }}
                className="grid gap-4"
              >
                <Surface className="rounded-[1.75rem] p-5">
                  <div className="flex items-center justify-between">
                    <p className="text-[0.72rem] font-semibold uppercase tracking-[0.36em] text-slate-500">
                      Live Signal Layer
                    </p>
                    <span className="rounded-full border border-emerald-200 bg-emerald-100/75 px-3 py-1 text-xs font-semibold text-emerald-700">
                      Stable
                    </span>
                  </div>
                  <div className="mt-6 grid grid-cols-2 gap-3">
                    <Surface className="rounded-[1.35rem] p-4">
                      <p className="text-[0.65rem] uppercase tracking-[0.32em] text-slate-500">
                        Coverage
                      </p>
                      <p className="mt-3 text-3xl font-semibold text-slate-950">128</p>
                      <p className="mt-1 text-sm text-slate-500">coastal nodes online</p>
                    </Surface>
                    <Surface className="rounded-[1.35rem] p-4">
                      <p className="text-[0.65rem] uppercase tracking-[0.32em] text-slate-500">
                        Response
                      </p>
                      <p className="mt-3 text-3xl font-semibold text-slate-950">6.4m</p>
                      <p className="mt-1 text-sm text-slate-500">average action latency</p>
                    </Surface>
                  </div>
                </Surface>

                <Surface className="rounded-[1.75rem] p-5">
                  <p className="text-[0.72rem] font-semibold uppercase tracking-[0.36em] text-slate-500">
                    Trusted by modern response teams
                  </p>
                  <div className="mt-5 grid gap-3">
                    {[
                      'Environmental agencies',
                      'Port authorities',
                      'Coastal resilience programs',
                    ].map((item) => (
                      <div
                        key={item}
                        className="flex items-center justify-between rounded-[1.2rem] border border-white/55 bg-white/45 px-4 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.82)]"
                      >
                        <span className="text-sm font-medium text-slate-700">{item}</span>
                        <ChevronRight size={16} className="text-slate-400" />
                      </div>
                    ))}
                  </div>
                </Surface>
              </motion.div>
            </div>
          </section>

          <section id="capabilities" className="px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
            <div className="mx-auto max-w-7xl">
              <motion.div {...fadeUp}>
                <SectionHeading
                  badge="Capabilities"
                  title="Every layer feels calm, but the intelligence underneath is deeply operational."
                  description="The interface is intentionally soft and spacious so decision-makers can focus on the signal, not the friction. Every card is designed to feel elevated, readable, and precise against the living Spline backdrop."
                />
              </motion.div>

              <div className="mt-10 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                {featureCards.map((feature, index) => {
                  const Icon = feature.icon;
                  return (
                    <motion.article
                      key={feature.title}
                      initial={{ opacity: 0, y: 26 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.2 }}
                      transition={{ duration: 0.6, ease: 'easeOut', delay: index * 0.06 }}
                      whileHover={{ y: -6 }}
                    >
                      <Surface className="h-full rounded-[1.8rem] p-6 transition duration-300 hover:border-sky-200/80 hover:shadow-[0_24px_60px_rgba(122,159,222,0.2)]">
                        <div className="glass-icon">
                          <Icon size={22} className="text-sky-600" />
                        </div>
                        <h3 className="mt-6 text-2xl font-semibold tracking-[-0.04em] text-slate-900">
                          {feature.title}
                        </h3>
                        <p className="mt-4 text-base leading-7 text-slate-600">
                          {feature.description}
                        </p>
                      </Surface>
                    </motion.article>
                  );
                })}
              </div>
            </div>
          </section>

          <section id="platform" className="px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
            <div className="mx-auto grid max-w-7xl gap-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(320px,0.95fr)] lg:items-start">
              <motion.div {...fadeUp}>
                <Surface className="rounded-[2rem] p-7 md:p-8">
                  <SectionHeading
                    badge="Why It Works"
                    title="Designed for agencies that need trust, speed, and clarity all at once."
                    description="The value of BioTwin X is not only the prediction itself. It is the ability to move from environmental signal to human approval inside an interface that remains calm under pressure."
                  />

                  <div className="mt-10 grid gap-4 md:grid-cols-3">
                    {[
                      { label: 'Protected regions', value: '246' },
                      { label: 'Vessel interactions', value: '1.8M' },
                      { label: 'Scenario comparisons', value: '18k' },
                    ].map((item) => (
                      <div
                        key={item.label}
                        className="rounded-[1.5rem] border border-white/55 bg-white/45 p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.84)]"
                      >
                        <p className="text-[0.66rem] uppercase tracking-[0.28em] text-slate-500">
                          {item.label}
                        </p>
                        <p className="mt-3 text-3xl font-semibold tracking-[-0.04em] text-slate-950">
                          {item.value}
                        </p>
                      </div>
                    ))}
                  </div>
                </Surface>
              </motion.div>

              <motion.div
                {...fadeUp}
                transition={{ ...fadeUp.transition, delay: 0.1 }}
                className="grid gap-4"
              >
                {timelineItems.map((item) => (
                  <Surface key={item.step} className="rounded-[1.7rem] p-5">
                    <div className="flex items-start gap-4">
                      <div className="glass-step">{item.step}</div>
                      <div>
                        <h3 className="text-xl font-semibold tracking-[-0.03em] text-slate-950">
                          {item.title}
                        </h3>
                        <p className="mt-3 text-base leading-7 text-slate-600">{item.detail}</p>
                      </div>
                    </div>
                  </Surface>
                ))}
              </motion.div>
            </div>
          </section>

          <section id="showcase" className="px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
            <div className="mx-auto max-w-7xl">
              <motion.div {...fadeUp}>
                <SectionHeading
                  badge="Showcase"
                  title="A product surface that feels curated, polished, and unmistakably premium."
                  description="Each layer is intentionally shaped to look elegant in motion while keeping the Spline scene present as an ambient design element rather than something hidden behind flat panels."
                  align="center"
                />
              </motion.div>

              <div className="mt-10 grid gap-5 lg:grid-cols-3">
                {showcaseCards.map((card, index) => (
                  <motion.article
                    key={card.title}
                    initial={{ opacity: 0, y: 28 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.24 }}
                    transition={{ duration: 0.65, ease: 'easeOut', delay: index * 0.08 }}
                    whileHover={{ y: -8 }}
                  >
                    <Surface className="showcase-panel h-full rounded-[2rem] p-6">
                      <p className="section-badge">{card.eyebrow}</p>
                      <h3 className="mt-5 text-3xl font-semibold tracking-[-0.04em] text-slate-950">
                        {card.title}
                      </h3>
                      <p className="mt-2 text-base font-medium text-sky-700">{card.subtitle}</p>
                      <p className="mt-5 text-base leading-7 text-slate-600">{card.description}</p>

                      <div className="mt-8 grid gap-3">
                        {card.metrics.map((metric) => (
                          <div
                            key={metric}
                            className="rounded-[1.25rem] border border-white/60 bg-white/45 px-4 py-3 text-sm font-medium text-slate-700 shadow-[inset_0_1px_0_rgba(255,255,255,0.84)]"
                          >
                            {metric}
                          </div>
                        ))}
                      </div>
                    </Surface>
                  </motion.article>
                ))}
              </div>
            </div>
          </section>

          <section id="proof" className="px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
            <div className="mx-auto max-w-7xl">
              <motion.div {...fadeUp}>
                <SectionHeading
                  badge="Social Proof"
                  title="Trusted by leaders who need precision without operational noise."
                  description="The strongest compliments are always the same: the product feels thoughtful, the AI feels explainable, and the experience inspires confidence before the first alert is even approved."
                  align="center"
                />
              </motion.div>

              <div className="mt-10 grid gap-5 lg:grid-cols-3">
                {testimonials.map((item, index) => (
                  <motion.blockquote
                    key={item.name}
                    initial={{ opacity: 0, y: 28 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.25 }}
                    transition={{ duration: 0.65, ease: 'easeOut', delay: index * 0.07 }}
                  >
                    <Surface className="h-full rounded-[1.9rem] p-6">
                      <p className="text-base leading-8 text-slate-700">“{item.quote}”</p>
                      <footer className="mt-8">
                        <p className="text-base font-semibold text-slate-950">{item.name}</p>
                        <p className="mt-1 text-sm text-slate-500">{item.role}</p>
                      </footer>
                    </Surface>
                  </motion.blockquote>
                ))}
              </div>
            </div>
          </section>

          <section id="cta" className="px-4 pb-16 pt-10 sm:px-6 lg:px-8 lg:pb-24">
            <div className="mx-auto max-w-6xl">
              <motion.div {...fadeUp}>
                <Surface className="rounded-[2.25rem] px-6 py-8 sm:px-8 sm:py-10 lg:px-12 lg:py-12">
                  <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
                    <div>
                      <p className="section-badge">Ready To Deploy</p>
                      <h2 className="mt-4 max-w-3xl text-4xl font-semibold tracking-[-0.05em] text-slate-950 sm:text-5xl">
                        Bring a refined AI decision layer to your marine response program.
                      </h2>
                      <p className="mt-5 max-w-2xl text-base leading-8 text-slate-600 md:text-lg">
                        Give analysts, responders, and leadership a shared surface that feels calm,
                        credible, and prepared for high-stakes environmental decisions.
                      </p>
                    </div>

                    <div className="flex flex-col gap-3 sm:flex-row lg:flex-col">
                      <button type="button" onClick={onViewWalkthrough} className="primary-button">
                        Request executive demo
                        <MoveRight size={17} />
                      </button>
                      <a href="#platform" className="secondary-button justify-center">
                        Review capabilities
                      </a>
                    </div>
                  </div>
                </Surface>
              </motion.div>
            </div>
          </section>
        </main>

        <footer className="px-4 pb-8 sm:px-6 lg:px-8">
          <div className="mx-auto flex max-w-7xl flex-col gap-4 rounded-[1.75rem] border border-white/45 bg-white/38 px-6 py-5 text-sm text-slate-500 shadow-[0_18px_50px_rgba(128,153,197,0.12)] backdrop-blur-2xl md:flex-row md:items-center md:justify-between">
            <div>
              <p className="font-semibold text-slate-800">BioTwin X</p>
              <p className="mt-1">Premium marine intelligence for prediction, response, and trust.</p>
            </div>
            <div className="flex flex-wrap items-center gap-5">
              <a href="#capabilities" className="transition hover:text-slate-900">
                Capabilities
              </a>
              <a href="#showcase" className="transition hover:text-slate-900">
                Product
              </a>
              <a href="#proof" className="transition hover:text-slate-900">
                Proof
              </a>
              <a href="#cta" className="transition hover:text-slate-900">
                Contact
              </a>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}

export default LuxeSplineLanding;
