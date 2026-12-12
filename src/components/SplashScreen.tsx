import React from 'react';
import { ArrowRight, Camera, CheckCircle2, ShieldCheck } from 'lucide-react';
import { SmartImage } from './SmartImage';

interface SplashScreenProps {
  onGetStarted: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onGetStarted }) => {
  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B1215] text-[#1E293B] dark:text-slate-100 flex flex-col justify-center px-5 py-8 lg:px-12">
      <div className="w-full max-w-md lg:max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        {/* Visual Showcase */}
        <div className="lg:col-span-6 order-1 lg:order-2">
          <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3 sm:p-4 shadow-sm">
            <SmartImage
              src="/src/assets/images/splash_hygiene_illustration_1796991229530.jpg"
              alt="Clean modern college canteen dining hall illustration"
              className="w-full aspect-square object-cover rounded-2xl"
              fallbackLabel="CleanCanteen Campus Dining"
            />
          </div>
        </div>

        {/* Brand & Primary CTA */}
        <div className="lg:col-span-6 order-2 lg:order-1 flex flex-col items-center lg:items-start text-center lg:text-left gap-6">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#0F766E] dark:text-[#14B8A6]">
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            <span>Campus Hygiene Monitoring Portal</span>
          </div>

          <div className="flex items-center gap-3.5">
            <div className="w-14 h-14 rounded-2xl bg-[#0F766E] text-white flex items-center justify-center shadow-sm shrink-0">
              <svg viewBox="0 0 32 32" className="w-8 h-8" fill="none" aria-hidden="true">
                <path
                  d="M16 3L6 7.5V15C6 21.6 10.3 27.6 16 29.5C21.7 27.6 26 21.6 26 15V7.5L16 3Z"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinejoin="round"
                />
                <path
                  d="M11.5 16.2L14.6 19.3L20.8 13"
                  stroke="#14B8A6"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <div className="text-left">
              <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#1E293B] dark:text-white">
                CleanCanteen
              </h1>
              <p className="text-base font-semibold text-[#0F766E] dark:text-[#14B8A6]">
                Clean Spaces, Healthy Places
              </p>
            </div>
          </div>

          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 max-w-md leading-relaxed">
            Snap a live photograph of dirty tables, overflowing bins, or washbasins and alert canteen supervisors in seconds with real-time cleanup verification.
          </p>

          <div className="w-full max-w-sm grid grid-cols-2 gap-3 text-left">
            <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-start gap-2.5">
              <Camera className="w-4 h-4 text-[#0F766E] dark:text-[#14B8A6] mt-0.5 shrink-0" aria-hidden="true" />
              <div>
                <p className="text-xs font-semibold text-[#1E293B] dark:text-slate-100">Live Camera Proof</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Real-time capture</p>
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[#16A34A] mt-0.5 shrink-0" aria-hidden="true" />
              <div>
                <p className="text-xs font-semibold text-[#1E293B] dark:text-slate-100">Verified Cleanups</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Live status tracking</p>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onGetStarted}
            className="w-full max-w-sm min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white font-semibold text-sm shadow-sm active:scale-[0.98] transition-all cursor-pointer"
          >
            <span>Get Started</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
};
