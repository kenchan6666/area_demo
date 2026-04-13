import './homepage.css'
import { HomepageNav } from './HomepageNav'
import { HeroCarousel } from './HeroCarousel'
import { ProblemSection } from './ProblemSection'
import { FeaturesSection } from './FeaturesSection'
import { BenefitsSection } from './BenefitsSection'
import { ComparisonSection } from './ComparisonSection'
import { CtaSection } from './CtaSection'
import { HomepageFooter } from './HomepageFooter'

export default function HomePage() {
  return (
    <div className="hp-page">
      <HomepageNav />
      <main>
        <HeroCarousel />
        <ProblemSection />
        <FeaturesSection />
        <BenefitsSection />
        <ComparisonSection />
        <CtaSection />
      </main>
      <HomepageFooter />
    </div>
  )
}
