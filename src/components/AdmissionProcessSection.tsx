import { CreditCard, FileText, FileUp } from 'lucide-react';
import { GlobalAdmissionForm } from './GlobalAdmissionForm';

const STEPS = [
  {
    num: 1,
    title: 'Fee payment',
    description: 'Pay the admission fee for the first semester/year or full program.',
    Icon: CreditCard,
  },
  {
    num: 2,
    title: 'Document upload',
    description: 'Upload supporting documents & submit your application.',
    Icon: FileText,
  },
  {
    num: 3,
    title: 'Application',
    description:
      'Fill in your basic, education & work experience-related details and pay the application fee to register.',
    Icon: FileUp,
  },
];

export function AdmissionProcessSection() {
  return (
    <section
      id="admission-process"
      className="py-16 sm:py-20 bg-[#F7F7F8] border-t border-neutral-200/70"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Heading matching reference layout */}
        <div className="text-center max-w-2xl mx-auto mb-10">
          <h2 className="font-sans font-bold text-3xl sm:text-4xl text-[#141414] tracking-tight">
            Admission Process
          </h2>
          <p className="mt-2.5 text-sm sm:text-base text-neutral-600">
            We are committed to providing a seamless and efficient admission process for our students.
          </p>
        </div>

        {/* 3-Step Card matching screenshot */}
        <div className="bg-white rounded-[22px] border border-neutral-200/80 shadow-[0_8px_30px_rgba(15,23,42,0.06)] px-6 py-9 sm:px-12 sm:py-11">
          <div className="relative">
            {/* Horizontal connecting line behind numbered circles on desktop */}
            <div
              aria-hidden="true"
              className="hidden md:block absolute top-5 left-[10%] right-[10%] h-[1.5px] bg-orange-200"
            />

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative z-10">
              {STEPS.map(({ num, title, description, Icon }) => (
                <div key={num} className="flex flex-col items-center text-center">
                  <div className="w-10 h-10 rounded-full bg-white border-2 border-[#F26522] text-[#F26522] font-semibold text-sm flex items-center justify-center shadow-xs tabular-nums">
                    {num}
                  </div>
                  <div className="mt-5 w-14 h-14 rounded-full bg-[#FFF1EA] text-[#F26522] flex items-center justify-center">
                    <Icon className="w-6 h-6 stroke-[2]" aria-hidden="true" />
                  </div>
                  <h3 className="mt-4 font-sans font-bold text-lg text-[#141414]">{title}</h3>
                  <p className="mt-2 text-sm text-neutral-600 leading-relaxed max-w-xs">
                    {description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Inline Apply Form directly below Admission Process */}
        <div className="mt-10 bg-white rounded-[22px] border border-neutral-200/80 shadow-[0_8px_30px_rgba(15,23,42,0.06)] px-6 py-8 sm:px-10 sm:py-10">
          <div className="mb-6">
            <h3 className="font-[Georgia,Cambria,'Times_New_Roman',Times,serif] font-normal text-2xl sm:text-3xl text-[#141414] leading-snug">
              Apply Now for UGC-Entitled Online Manipal Programs
            </h3>
            <p className="mt-1.5 text-sm text-neutral-600">
              Start your admission application and receive fee breakdown, scholarship eligibility, and counselling support.
            </p>
          </div>
          <GlobalAdmissionForm
            variant="inline-blog"
            sourceType="admission_page"
            formName="admission_process_inline_form"
            sourcePage="/#admission-process"
            submitLabel="Apply Now"
          />
        </div>
      </div>
    </section>
  );
}
