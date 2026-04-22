import Image from "next/image";

type CompanionStageProps = {
  poseSrc: string;
};

export function CompanionStage({ poseSrc }: CompanionStageProps) {
  return (
    <section className="relative flex min-h-[560px] items-end justify-center sm:min-h-[700px] lg:min-h-[860px]">
      <div className="absolute left-1/2 top-[24%] h-[30rem] w-[30rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#d5f7ff]/16 blur-3xl sm:h-[42rem] sm:w-[42rem] lg:h-[54rem] lg:w-[54rem]" />
      <div className="absolute left-1/2 top-[39%] h-[34rem] w-[19rem] -translate-x-1/2 rounded-full bg-[radial-gradient(circle_at_50%_10%,rgba(255,255,255,0.22),rgba(122,207,255,0.08)_45%,transparent_72%)] blur-2xl sm:h-[46rem] sm:w-[26rem] lg:h-[58rem] lg:w-[33rem]" />
      <div className="absolute inset-x-[24%] bottom-4 h-16 rounded-full bg-black/40 blur-3xl sm:bottom-6 sm:h-20" />

      <div className="relative z-10 flex w-full justify-center">
        <div className="relative h-[620px] w-[430px] translate-y-10 sm:h-[820px] sm:w-[560px] sm:translate-y-14 lg:h-[1080px] lg:w-[740px] lg:translate-y-20">
          <Image
            src={poseSrc}
            alt="Frost, the study companion"
            fill
            priority
            className="object-contain object-bottom drop-shadow-[0_28px_60px_rgba(0,0,0,0.52)]"
            sizes="(max-width: 640px) 96vw, (max-width: 1024px) 70vw, 740px"
          />
        </div>
      </div>
    </section>
  );
}
