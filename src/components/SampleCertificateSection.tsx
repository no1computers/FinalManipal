interface SampleCertificateSectionProps {
  onApplyClick: () => void;
}

export function SampleCertificateSection({ onApplyClick }: SampleCertificateSectionProps) {
  return (
    <section id="sample-certificate" className="bg-white pt-10 sm:pt-12">
      <div className="w-full bg-[#F05A1A] py-12 sm:py-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Left: Official Sample Degree Certificate */}
          <div className="md:col-span-5 flex justify-center md:justify-end">
            <img
              src="/assets/certificate/sample_certificate.webp"
              alt="Sample Certificate of Online Manipal"
              width={440}
              height={310}
              referrerPolicy="no-referrer"
              loading="lazy"
              decoding="async"
              className="w-full max-w-[440px] h-auto block shadow-[0_14px_34px_rgba(0,0,0,0.22)]"
            />
          </div>

          {/* Right: Heading, Subtitle & Apply Now CTA */}
          <div className="md:col-span-7 text-left md:pl-4">
            <h2 className="font-sans font-bold text-[26px] sm:text-[34px] text-white tracking-tight leading-[1.2]">
              Sample Certificate of Online Manipal
            </h2>
            <p className="mt-2.5 text-[15.5px] sm:text-[17px] text-white/95 font-normal">
              Get a prestigious degree
            </p>
            <button
              type="button"
              onClick={onApplyClick}
              className="mt-6 inline-flex items-center justify-center px-9 py-3 rounded-[8px] bg-white hover:bg-neutral-100 text-[#F05A1A] font-semibold text-[15px] shadow-sm transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-white"
            >
              Apply Now
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
