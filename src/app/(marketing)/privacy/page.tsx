import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacy policy" };

export default function PrivacyPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-6 py-16">
      <h1 className="text-3xl font-bold">Privacy policy</h1>
      <div className="mt-6 space-y-4 text-sm leading-relaxed text-ink-secondary">
        <p>
          This is a placeholder privacy policy for the GrowthLens MVP. Replace it with a reviewed policy before public
          launch.
        </p>
        <p>
          <strong>What we collect.</strong> Account details (email, name), creator profile information you enter,
          Instagram performance data you import manually, files you upload, and payment records processed by Stripe. We
          do not store card details.
        </p>
        <p>
          <strong>How we use it.</strong> To generate your audits and content recommendations, operate your account,
          and improve the product. AI providers process the data you submit solely to generate your reports.
        </p>
        <p>
          <strong>Your rights.</strong> You can request export or deletion of your data at any time by contacting
          support. Deleting a creator profile removes its imported data.
        </p>
      </div>
    </div>
  );
}
