import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import ReviewsPage from "@/app/reviews/page";
import { chatReviews } from "@/lib/reviewPhotos";
import { FACEBOOK_REVIEWS_URL } from "@/lib/socialReviews";
import ReviewCard from "./ReviewCard";
import SocialReviewCard from "./SocialReviewCard";
import { ReviewPhotoGallery } from "./ReviewPhotos";
import SocialReviewsSection from "./SocialReviewsSection";

vi.mock("@/lib/api", () => ({ default: {} }));
vi.mock("@/components/Reveal", () => ({ default: ({ children }: { children: React.ReactNode }) => children }));

describe("Storefront B reviews", () => {
  const html = renderToStaticMarkup(<ReviewsPage />);
  it.each(["photos", "facebook", "verified"])("keeps one #%s even before API results", id => {
    expect(html).toContain(`href="#${id}"`);
    expect(html.match(new RegExp(`id="${id}"`, "g"))).toHaveLength(1);
  });

  it("includes the entire redacted album and fallback source without inventing scores", () => {
    expect(html.match(/-sm\.webp"/g)).toHaveLength(32);
    expect(html).toContain(FACEBOOK_REVIEWS_URL);
    expect(html).not.toContain("จาก 5 ดาว");
    for (const photo of chatReviews) expect(html).toContain(`src="${photo.thumbnail}"`);
  });

  it("keeps uploaded photos and captions after the built-in album", () => {
    const photos = [...chatReviews, { id: 1, url: "/extra.jpg", caption: "รูปเพิ่มเติม", width: 400, height: 400 }];
    const markup = renderToStaticMarkup(<ReviewPhotoGallery photos={photos} onOpen={vi.fn()} />);
    expect(markup).toContain("33 ภาพ");
    expect(markup.indexOf("/extra.jpg")).toBeGreaterThan(markup.indexOf("32-sm.webp"));
    expect(markup).toContain("รูปเพิ่มเติม");
  });

  it("keeps home album links when only the local photos are ready", () => {
    expect(renderToStaticMarkup(<SocialReviewsSection />)).toContain('href="/reviews#photos"');
  });

  it("keeps social recommendations separate from verified scores", () => {
    const social = renderToStaticMarkup(<SocialReviewCard review={{ id: 1, source: "FACEBOOK",
      name: "ทดสอบ", text: "ข้อความต้นฉบับ", recommended: true, reviewedOn: null, sourceUrl: null, images: [] }} />);
    expect(social).toContain("ข้อความต้นฉบับ");
    expect(social).toContain("แนะนำร้านนี้");
    expect(social).not.toContain("จาก 5 ดาว");
    const verified = renderToStaticMarkup(<ReviewCard review={{ id: 2, displayName: "ทดสอบ", rating: 2, comment: "ความคิดเห็น",
      productName: null, variantLabel: null, images: ["/test.jpg"], helpfulCount: 0, votedByMe: false,
      adminReply: "ตอบจากร้าน", adminReplyAt: null, createdAt: null, channel: "STORE" }} onVote={vi.fn()} />);
    for (const text of ["2 จาก 5 ดาว", "ตอบจากร้าน", "หน้าร้าน", "ขยายรูปรีวิว", "มีประโยชน์"]) expect(verified).toContain(text);
  });
});
