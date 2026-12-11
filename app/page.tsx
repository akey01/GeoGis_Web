'use client';

import React, { useState } from 'react';
import Navbar from '@/src/components/landing/Navbar';
import HeroSection from '@/src/components/landing/HeroSection';
import ProblemSection from '@/src/components/landing/ProblemSection';
import SolutionTimelineSection from '@/src/components/landing/SolutionTimelineSection';
import RoiCalculatorSection from '@/src/components/landing/RoiCalculatorSection';
import SectorUseCasesSection from '@/src/components/landing/SectorUseCasesSection';
import PricingSection from '@/src/components/landing/PricingSection';
import CustomSolutionsSection from '@/src/components/landing/CustomSolutionsSection';
import StandardsFaqFooter from '@/src/components/landing/StandardsFaqFooter';

export default function HomePage() {
  const [selectedPlan, setSelectedPlan] = useState<string>('');
  const [roiSummary, setRoiSummary] = useState<string>('');

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1">
        <HeroSection />
        <ProblemSection />
        <SolutionTimelineSection />
        <RoiCalculatorSection onSelectRoiSummary={setRoiSummary} />
        <SectorUseCasesSection />
        <PricingSection onSelectPlan={setSelectedPlan} />
        <CustomSolutionsSection selectedPlan={selectedPlan} roiSummary={roiSummary} />
      </main>
      <StandardsFaqFooter />
    </div>
  );
}
