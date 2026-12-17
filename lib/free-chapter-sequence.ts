import { createHmac, timingSafeEqual } from "node:crypto";
import { Resend } from "resend";

const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  "https://awakenedperspectivepress.com"
).replace(/\/+$/, "");

const FROM_EMAIL =
  "Awakened Perspective Press <noreply@awakenedperspectivepress.com>";

const REPLY_TO = "hello@awakenedperspectivepress.com";

const unsubscribeSecret = process.env.EMAIL_UNSUBSCRIBE_SECRET;

export const FREE_CHAPTER_EMAILS = [
  {
    subject: "What If Your Reality Is a Reflection?",
    heading: "The Reflection",
    paragraphs: [
      "When you requested the opening of Understanding External Reflections, you began exploring a different way of looking at your experiences.",
      "One of the central questions is worth carrying with you: What if the way you experience an event is influenced not only by what happened, but also by the beliefs and interpretations through which you see it?",
      "This isn't about pretending difficult circumstances don't exist. It's about becoming curious about the meaning we give them and whether another perspective might be available.",
      "Think about something that has been on your mind lately. What are you assuming about it? Is that assumption the only way to understand what is happening?",
      "Sometimes a new question can open a door that an old conclusion kept closed.",
    ],
  },
  {
    subject: "The Experience Is the Reward",
    heading: "The Journey Is Part of the Reward",
    paragraphs: [
      "We often measure life by the outcomes we hope to reach. We look toward the next milestone and imagine that fulfillment will arrive when we finally get there.",
      "But what happens to the experience we are living while we wait?",
      "The idea that the experience itself has value is central to Abundance Abounds. We can have goals and still appreciate the present. We can want something different without treating today as something merely to endure.",
      "Consider one thing you are working toward. Is there something meaningful in the experience of moving toward it that you have been overlooking?",
      "What if the experience is not simply the path to the reward? What if it is part of the reward itself?",
    ],
  },
  {
    subject: "What Does Abundance Really Mean?",
    heading: "Living Abundance",
    paragraphs: [
      "Abundance is often associated with having more: more money, more possessions, more opportunities, or more of whatever we believe is missing.",
      "Those things can matter. Practical needs and meaningful goals are real. But abundance can also be explored as a way of experiencing life rather than simply a quantity of things we possess.",
      "Appreciation, curiosity, possibility, and participation in the present can all influence how we experience the life unfolding around us.",
      "Try asking yourself: Where is my attention focused on what is missing? What is already available to appreciate, explore, or experience?",
      "Abundance Abounds continues this exploration by moving from understanding a perspective toward living it.",
    ],
  },
  {
    subject: "Where Does Your Greatest Joy Live?",
    heading: "Discovering Greatest Joy",
    paragraphs: [
      "We often connect joy to circumstances. Something good happens, and then we feel good. When circumstances change, our experience can change with them.",
      "But what if discovering joy also involves an internal shift in how we relate to life?",
      "Finding Greatest Joy explores the possibility that our experience is influenced by where we place our attention and how we participate in each moment.",
      "This does not mean denying sadness, disappointment, or uncertainty. It means allowing those experiences to be part of life without assuming they define everything life can be.",
      "Think of a time when you felt genuinely engaged in life. What was different about the way you were experiencing that moment?",
    ],
  },
  {
    subject: "Three Books. One Journey.",
    heading: "Conversations With My Inner Being",
    paragraphs: [
      "The three books in Conversations With My Inner Being explore a connected journey.",
      "Understanding External Reflections begins with investigating how we interpret and experience life.",
      "Abundance Abounds continues by exploring what it means to experience abundance as part of living, rather than something we simply wait to acquire.",
      "Finding Greatest Joy turns toward the internal shift that can change how we participate in life.",
      "Together, they invite us to question familiar assumptions, explore new perspectives, and remain open to what becomes possible.",
      "You can explore the complete collection on the Awakened Perspective Press website.",
    ],
  },
  {
    subject: "Your Invitation to Continue",
    heading: "Love. Investigate. Venture. Enjoy.",
    paragraphs: [
      "Thank you for spending time with the opening pages of Understanding External Reflections.",
      "The philosophy behind this journey can be expressed in four simple words: Love. Investigate. Venture. Enjoy.",
      "Love the life you are experiencing. Investigate what you believe and what might be possible. Venture toward what inspires your curiosity. Enjoy the experience, not only the destination you hope to reach.",
      "There is no requirement to agree with every idea or reach a final answer. The invitation is to remain curious and discover what resonates with your own experience.",
      "If you would like to continue the conversation, I invite you to explore all three books in Conversations With My Inner Being.",
    ],
  },
] as const;

function createToken(email: string) {
  if (!unsubscribeSecret) {
    throw new Error("EMAIL_UNSUBSCRIBE_SECRET is not configured.");
  }

  return createHmac("sha256", unsubscribeSecret)
    .update(email.trim().toLowerCase())
    .digest("hex");
}

export function createFreeChapterUnsubscribeUrl(email: string) {
  const normalizedEmail = email.trim().toLowerCase();
  const token = createToken(normalizedEmail);
  const url = new URL("/free-chapter/unsubscribe", SITE_URL);

  url.searchParams.set("email", normalizedEmail);
  url.searchParams.set("token", token);

  return url.toString();
}

export function verifyFreeChapterUnsubscribeToken(
  email: string,
  token: string
) {
  if (!unsubscribeSecret || !/^[a-f0-9]{64}$/i.test(token)) {
    return false;
  }

  const expected = createToken(email);

  return timingSafeEqual(
    Buffer.from(expected, "hex"),
    Buffer.from(token, "hex")
  );
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };

    return entities[character];
  });
}

export function renderFreeChapterEmail(
  name: string,
  step: number,
  unsubscribeUrl: string
) {
  const message = FREE_CHAPTER_EMAILS[step];

  if (!message) {
    throw new Error(`Invalid free chapter email step: ${step}`);
  }

  const paragraphs = message.paragraphs
    .map(
      (paragraph) =>
        `<p style="margin:0 0 18px">${escapeHtml(paragraph)}</p>`
    )
    .join("");

  const safeName = escapeHtml(name);
  const safeHeading = escapeHtml(message.heading);
  const safeUnsubscribeUrl = escapeHtml(unsubscribeUrl);
  const storefrontUrl = escapeHtml(
    `${SITE_URL}/conversations-with-my-inner-being`
  );

  return `
    <div style="font-family:Arial,sans-serif;line-height:1.8;color:#243447;max-width:620px;margin:0 auto;padding:24px">
      <div style="background:#102a43;padding:28px 24px;text-align:center;border-radius:8px 8px 0 0">
        <p style="color:#d6b56d;letter-spacing:2px;font-size:12px;margin:0 0 10px">AWAKENED PERSPECTIVE PRESS</p>
        <h1 style="color:#ffffff;font-size:27px;margin:0">${safeHeading}</h1>
      </div>
      <div style="border:1px solid #e5e7eb;border-top:0;padding:28px 24px;border-radius:0 0 8px 8px">
        <p>Hi ${safeName},</p>
        ${paragraphs}
        <p style="margin:28px 0;text-align:center">
          <a href="${storefrontUrl}" style="display:inline-block;background:#102a43;color:#ffffff;text-decoration:none;padding:13px 22px;border-radius:5px;font-weight:bold">
            Explore the Trilogy
          </a>
        </p>
        <p>Warm regards,<br /><strong>Gary Walker</strong><br />Awakened Perspective Press</p>
        <hr style="border:0;border-top:1px solid #e5e7eb;margin:28px 0 16px" />
        <p style="font-size:12px;color:#6b7280">
          You're receiving these reflections because you requested the free reading preview and agreed to receive occasional reflections and book updates.
          <a href="${safeUnsubscribeUrl}" style="color:#6b7280">Unsubscribe</a>.
        </p>
      </div>
    </div>
  `;
}

export async function sendFreeChapterSequenceEmail({
  name,
  email,
  step,
}: {
  name: string;
  email: string;
  step: number;
}) {
  const apiKey = process.env.RESEND_API_KEY;

  if (!apiKey) {
    throw new Error("RESEND_API_KEY is not configured.");
  }

  const message = FREE_CHAPTER_EMAILS[step];

  if (!message) {
    throw new Error(`Invalid free chapter email step: ${step}`);
  }

  const unsubscribeUrl = createFreeChapterUnsubscribeUrl(email);
  const resend = new Resend(apiKey);

  return resend.emails.send({
    from: FROM_EMAIL,
    to: [email],
    replyTo: REPLY_TO,
    subject: message.subject,
    html: renderFreeChapterEmail(name, step, unsubscribeUrl),
  });
}