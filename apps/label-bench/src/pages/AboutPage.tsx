import { AppShell } from '@x10/shared/runtime';
import { Callout, PageHeader, Section, Stat, StatStrip } from '@x10/shared/ui';

import { ALLERGENS_14, COMPOUND_EXPAND_PCT, SPEC_STALE_DAYS } from '../domain/config';

export function AboutPage() {
  return (
    <AppShell>
      <PageHeader title="About Label Bench" />

      <div className="space-y-6 max-w-3xl">
        <p className="text-sm leading-relaxed text-fg">
          Label Bench builds compliant food labels from verified ingredient specifications, expands compound ingredients
          above {COMPOUND_EXPAND_PCT}%, bolds all {ALLERGENS_14.length} major allergens, and traces cross-contact
          carry-over across shared kitchen stations so free-from claims are earned rather than guessed.
        </p>

        <StatStrip columns={4}>
          <Stat label="Major allergens" value={`${ALLERGENS_14.length}`} />
          <Stat label="Compound rule" value={`>${COMPOUND_EXPAND_PCT}%`} />
          <Stat label="Spec review cycle" value={`${SPEC_STALE_DAYS} d`} />
          <Stat label="Sign-off rule" value="Approver ≠ owner" />
        </StatStrip>

        <Section title="Labelling & cross-contact rules">
          <ul className="list-disc pl-5 space-y-2 text-sm text-muted">
            <li>
              <strong className="text-fg">Weight order &amp; EU 2% rule:</strong> Ingredients are listed in descending
              weight order; compound ingredients above {COMPOUND_EXPAND_PCT}% of finished weight are expanded into their
              component parts with all {ALLERGENS_14.length} allergens emphasised in bold.
            </li>
            <li>
              <strong className="text-fg">Quantitative declaration (QUID):</strong> Any ingredient named in the product
              title displays its percentage of finished weight to the nearest whole number.
            </li>
            <li>
              <strong className="text-fg">Cross-contact carry-over:</strong> Allergens carry forward at a station on
              the same day whenever the preceding run was not wet-cleaned or the station is <code>dry-only</code>.
              Precautionary &ldquo;May contain&rdquo; lists only carried allergens not already present in the recipe.
            </li>
            <li>
              <strong className="text-fg">Free-from claims &amp; separation of duties:</strong> Claims such as{' '}
              <code>nut-free</code> or <code>vegan</code> are blocked if a forbidden allergen reaches the product via
              ingredients or carry-over. Editing an approved product&apos;s lines resets it to draft, and an owner
              cannot approve their own label.
            </li>
          </ul>
        </Section>

        <Callout tone="neutral" title="Process support">
          Label Bench supports community kitchen labelling and allergen workflow management; it is not legal, food
          safety certification, or regulatory compliance advice.
        </Callout>
      </div>
    </AppShell>
  );
}
