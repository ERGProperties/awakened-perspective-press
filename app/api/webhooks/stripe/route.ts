import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import Stripe from "stripe";
import { Resend } from "resend";
import { prisma } from "@/lib/prisma";
import { createDownloadToken } from "@/lib/download-token";

export const runtime = "nodejs";

const publisherEmail = "gary@awakenedperspectivepress.com";
const metaPixelId = "1057775080418962";

function hashEmail(email: string): string {
  return createHash("sha256")
    .update(email.trim().toLowerCase())
    .digest("hex");
}

// Send verified purchases to Meta Conversions API.
async function sendMetaPurchaseEvent({
  email,
  sessionId,
  eventTime,
  value,
  contentName,
  contentIds,
  eventSourceUrl,
}: {
  email: string;
  sessionId: string;
  eventTime: number;
  value: number;
  contentName: string;
  contentIds: string[];
  eventSourceUrl: string;
}): Promise<void> {
  const accessToken = process.env.META_CONVERSIONS_API_TOKEN;

  if (!accessToken) {
    console.error("Meta Conversions API token is not configured.");
    return;
  }

  try {
    const response = await fetch(
      `https://graph.facebook.com/v26.0/${metaPixelId}/events?access_token=${encodeURIComponent(accessToken)}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          data: [
            {
              event_name: "Purchase",
              event_time: eventTime,
              event_id: `purchase_${sessionId}`,
              action_source: "website",
              event_source_url: eventSourceUrl,
              user_data: {
                em: [hashEmail(email)],
              },
              custom_data: {
                currency: "USD",
                value,
                content_name: contentName,
                content_type: "product",
                content_ids: contentIds,
              },
            },
          ],
        }),
        cache: "no-store",
      }
    );

    if (!response.ok) {
      const details = await response.text();

      console.error(
        "Meta Purchase event failed:",
        response.status,
        details
      );

      return;
    }

    const result = await response.json();

    console.info(
      "Meta Purchase event accepted:",
      result.events_received
    );
  } catch (error) {
    // Tracking failures must never interrupt a paid order.
    console.error("Meta Conversions API request failed:", error);
  }
}

const PHYSICAL: Record<
  string,
  { env: string; label: string; cents: number; box?: boolean }
> = {
  "understanding-external-reflections-hardcover": {
    env: "STRIPE_PRICE_ID_UER_HARDCOVER",
    label: "Understanding External Reflections — Hardcover",
    cents: 2699,
  },
  "abundance-abounds-hardcover": {
    env: "STRIPE_PRICE_ID_ABUNDANCE_HARDCOVER",
    label: "Abundance Abounds — Hardcover",
    cents: 2699,
  },
  "finding-greatest-joy-hardcover": {
    env: "STRIPE_PRICE_ID_FINDING_JOY_HARDCOVER",
    label: "Finding Greatest Joy — Hardcover",
    cents: 2699,
  },
  "conversations-with-my-inner-being-box-set": {
    env: "STRIPE_PRICE_ID_CONVERSATIONS_BOX_SET",
    label:
      "Conversations With My Inner Being — Three-Book Hardcover Box Set",
    cents: 6999,
    box: true,
  },
};

type ShipDetails = {
  name?: string | null;
  address?: {
    line1?: string | null;
    line2?: string | null;
    city?: string | null;
    state?: string | null;
    postal_code?: string | null;
    country?: string | null;
  } | null;
};

function htmlSafe(s: string): string {
  return s.replace(
    /[&<>"']/g,
    (c) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[c] ?? c
  );
}

// Existing physical book order processing.
async function processPhysicalOrder(
  session: Stripe.Checkout.Session,
  stripe: Stripe,
  resend: Resend
): Promise<void> {
  const product = PHYSICAL[session.metadata?.product ?? ""];

  if (!product) {
    throw new Error("Unknown physical book product.");
  }

  const email =
    session.customer_details?.email ?? session.customer_email;
  const priceId = process.env[product.env];

  if (
    session.payment_status !== "paid" ||
    session.mode !== "payment" ||
    !email ||
    !priceId ||
    session.amount_total !== product.cents ||
    session.currency !== "usd"
  ) {
    throw new Error("Physical order payment verification failed.");
  }

  const items = await stripe.checkout.sessions.listLineItems(
    session.id,
    { limit: 5 }
  );

  if (
    !items.data.some(
      (i) =>
        i.price?.id === priceId &&
        i.quantity === 1 &&
        i.amount_total === product.cents
    )
  ) {
    throw new Error("Physical order line item verification failed.");
  }

  const s = session as Stripe.Checkout.Session & {
    collected_information?: {
      shipping_details?: ShipDetails | null;
    };
    shipping_details?: ShipDetails | null;
  };

  const ship =
    s.collected_information?.shipping_details ?? s.shipping_details;
  const a = ship?.address;

  if (!a?.line1 || !a.postal_code) {
    throw new Error("Paid physical order has no complete shipping address.");
  }

  const address = [
    ship?.name,
    a.line1,
    a.line2,
    [a.city, a.state, a.postal_code]
      .filter(Boolean)
      .join(", "),
    a.country,
  ]
    .filter(Boolean)
    .join("\n");

  const intent =
    typeof session.payment_intent === "string"
      ? session.payment_intent
      : null;

  const purchase = await prisma.purchase.upsert({
    where: { stripeSessionId: session.id },
    create: {
      stripeSessionId: session.id,
      stripePaymentIntentId: intent,
      email,
      productName: product.label,
      amountPaid: session.amount_total,
      currency: session.currency,
      paymentStatus: "paid",
    },
    update: {
      stripePaymentIntentId: intent,
      email,
      productName: product.label,
      amountPaid: session.amount_total,
      currency: session.currency,
      paymentStatus: "paid",
    },
  });

  if (purchase.emailSentAt) return;

  const amount = (session.amount_total / 100).toFixed(2);

  const fulfillment = product.box
    ? "BOX SET: Fulfill three hardcovers — Understanding External Reflections, Abundance Abounds, and Finding Greatest Joy — PLUS one complimentary paperback of Awakening: A Different Perspective Is a Better Understanding."
    : "Fulfill one hardcover copy of the purchased title.";

  const pub = await resend.emails.send(
    {
      from: "Awakened Perspective Press <hello@awakenedperspectivepress.com>",
      to: [publisherEmail],
      replyTo: email,
      subject: "PAID PHYSICAL BOOK ORDER — " + product.label,
      html:
        "<h1>New Paid Physical Book Order</h1>" +
        "<p><b>Product:</b> " +
        htmlSafe(product.label) +
        "</p><p><b>Amount paid:</b> $" +
        amount +
        " USD</p><p><b>Customer:</b> " +
        htmlSafe(email) +
        "</p><p><b>Stripe session:</b> " +
        htmlSafe(session.id) +
        "</p><h2>Ship to</h2><p>" +
        htmlSafe(address).replace(/\n/g, "<br>") +
        "</p><h2>Printer fulfillment instructions</h2><p>" +
        htmlSafe(fulfillment) +
        "</p><p>Free U.S. shipping. Arrange printing and shipment manually; no shipment is booked automatically.</p>",
      text: [
        "PAID PHYSICAL BOOK ORDER",
        "Product: " + product.label,
        "Amount paid: $" + amount + " USD",
        "Customer: " + email,
        "Stripe session: " + session.id,
        "",
        "SHIP TO",
        address,
        "",
        "PRINTER INSTRUCTIONS",
        fulfillment,
        "Free U.S. shipping. Arrange printing and shipment manually.",
      ].join("\n"),
    },
    { idempotencyKey: "publisher-order-" + session.id }
  );

  if (pub.error) {
    throw new Error(
      "Publisher order notification failed: " + pub.error.message
    );
  }

  const customer = await resend.emails.send(
    {
      from: "Awakened Perspective Press <hello@awakenedperspectivepress.com>",
      to: [email],
      subject: "Your Awakened Perspective Press order is confirmed",
      html:
        "<h1>Thank you for your order.</h1><p>We received your payment for <b>" +
        htmlSafe(product.label) +
        "</b>.</p><p>Amount paid: $" +
        amount +
        " USD.</p><p>Your order includes free shipping within the United States.</p>" +
        (product.box
          ? "<p>Your box set includes all three hardcover books and a complimentary paperback copy of <i>Awakening: A Different Perspective Is a Better Understanding</i>.</p>"
          : "") +
        "<p>We will use the shipping address provided at checkout to arrange fulfillment.</p><p>Awakened Perspective Press</p>",
      text: [
        "Thank you for your order.",
        "Product: " + product.label,
        "Amount paid: $" + amount + " USD",
        "Free U.S. shipping.",
        ...(product.box
          ? [
              "Includes three hardcovers plus a complimentary paperback of Awakening: A Different Perspective Is a Better Understanding.",
            ]
          : []),
        "We will use your checkout shipping address to arrange fulfillment.",
      ].join("\n"),
    },
    { idempotencyKey: "customer-order-confirmation-" + session.id }
  );

  if (customer.error) {
    throw new Error(
      "Customer order confirmation failed: " + customer.error.message
    );
  }

  await prisma.purchase.update({
    where: { stripeSessionId: session.id },
    data: { emailSentAt: new Date() },
  });
}

// Digital eBook products and their entitlements.
const DIGITAL_PRODUCTS: Record<
  string,
  {
    env: string;
    label: string;
    cents: number;
    books: string[];
  }
> = {
  "understanding-external-reflections-ebook": {
    env: "STRIPE_PRICE_ID_UER_EBOOK",
    label: "Understanding External Reflections — eBook",
    cents: 799,
    books: ["understanding-external-reflections"],
  },
  "abundance-abounds-ebook": {
    env: "STRIPE_PRICE_ID_ABUNDANCE_EBOOK",
    label: "Abundance Abounds — eBook",
    cents: 799,
    books: ["abundance-abounds"],
  },
  "finding-greatest-joy-ebook": {
    env: "STRIPE_PRICE_ID_FINDING_JOY_EBOOK",
    label: "Finding Greatest Joy — eBook",
    cents: 799,
    books: ["finding-greatest-joy"],
  },
  "complete-digital-collection": {
    env: "STRIPE_PRICE_ID_DIGITAL_COLLECTION",
    label:
      "Conversations With My Inner Being — Complete Digital Collection",
    cents: 1499,
    books: [
      "understanding-external-reflections",
      "abundance-abounds",
      "finding-greatest-joy",
    ],
  },
};

// Process a verified digital purchase, deliver PDFs, and report Purchase to Meta.
async function processDigitalOrder(
  session: Stripe.Checkout.Session,
  stripe: Stripe,
  resend: Resend,
  eventTime: number
): Promise<void> {
  const productKey = session.metadata?.product ?? "";
  const product = DIGITAL_PRODUCTS[productKey];

  if (!product) {
    throw new Error("Unknown digital eBook product.");
  }

  const email =
    session.customer_details?.email ?? session.customer_email;
  const priceId = process.env[product.env];
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;

  if (
    session.payment_status !== "paid" ||
    session.mode !== "payment" ||
    !email ||
    !priceId ||
    !siteUrl ||
    session.amount_total !== product.cents ||
    session.currency !== "usd"
  ) {
    throw new Error("Digital purchase payment verification failed.");
  }

  const lineItems = await stripe.checkout.sessions.listLineItems(
    session.id,
    { limit: 5 }
  );

  const validLineItem = lineItems.data.some(
    (item) =>
      item.price?.id === priceId &&
      item.quantity === 1 &&
      item.amount_total === product.cents
  );

  if (!validLineItem) {
    throw new Error("Digital purchase line item verification failed.");
  }

  const metadataBooks = (session.metadata?.digital_books ?? "")
    .split(",")
    .filter(Boolean);

  if (
    metadataBooks.length !== product.books.length ||
    product.books.some((book) => !metadataBooks.includes(book))
  ) {
    throw new Error("Digital purchase entitlement verification failed.");
  }

  const { token, tokenHash } = createDownloadToken(session.id);

  const paymentIntentId =
    typeof session.payment_intent === "string"
      ? session.payment_intent
      : null;

  const purchase = await prisma.purchase.upsert({
    where: { stripeSessionId: session.id },
    create: {
      stripeSessionId: session.id,
      stripePaymentIntentId: paymentIntentId,
      email,
      productName: `digital:${product.books.join(",")}`,
      amountPaid: session.amount_total,
      currency: session.currency,
      paymentStatus: "paid",
      downloadTokenHash: tokenHash,
      downloadExpiresAt: new Date(
        Date.now() + 7 * 24 * 60 * 60 * 1000
      ),
    },
    update: {
      stripePaymentIntentId: paymentIntentId,
      email,
      productName: `digital:${product.books.join(",")}`,
      amountPaid: session.amount_total,
      currency: session.currency,
      paymentStatus: "paid",
      downloadTokenHash: tokenHash,
      downloadExpiresAt: new Date(
        Date.now() + 7 * 24 * 60 * 60 * 1000
      ),
    },
  });

  // Send Purchase to the selected Meta Pixel after Stripe verification.
  // The stable event ID helps Meta identify webhook retries as the same order.
  await sendMetaPurchaseEvent({
    email,
    sessionId: session.id,
    eventTime,
    value: product.cents / 100,
    contentName: product.label,
    contentIds: [productKey],
    eventSourceUrl: `${siteUrl}/digital-collection`,
  });

  // Do not resend delivery emails if they have already been sent.
  if (purchase.emailSentAt) return;

  const downloadLinks = product.books.map((book) => {
    const url =
      `${siteUrl}/api/ebook-download?token=${encodeURIComponent(token)}` +
      `&book=${encodeURIComponent(book)}`;

    const labels: Record<string, string> = {
      "understanding-external-reflections":
        "Understanding External Reflections",
      "abundance-abounds": "Abundance Abounds",
      "finding-greatest-joy": "Finding Greatest Joy",
    };

    return { book, url, label: labels[book] };
  });

  const amount = (product.cents / 100).toFixed(2);

  const htmlLinks = downloadLinks
    .map(
      (link) =>
        `<p style="margin:18px 0"><a href="${link.url}" style="background:#f2b24a;color:#071b33;padding:13px 20px;text-decoration:none;border-radius:8px;font-weight:bold">Download ${link.label}</a></p>`
    )
    .join("");

  const textLinks = downloadLinks
    .map((link) => `${link.label}\n${link.url}`)
    .join("\n\n");

  const publisherNotice = await resend.emails.send(
    {
      from: "Awakened Perspective Press <hello@awakenedperspectivepress.com>",
      to: [publisherEmail],
      replyTo: email,
      subject: `New Digital eBook Order — ${product.label}`,
      html: `
        <h1>New Paid Digital Order</h1>
        <p><strong>Product:</strong> ${htmlSafe(product.label)}</p>
        <p><strong>Amount paid:</strong> $${amount} USD</p>
        <p><strong>Customer:</strong> ${htmlSafe(email)}</p>
        <p><strong>Stripe session:</strong> ${htmlSafe(session.id)}</p>
        <p><strong>Books included:</strong> ${product.books.join(", ")}</p>
      `,
      text: [
        "New Paid Digital Order",
        `Product: ${product.label}`,
        `Amount paid: $${amount} USD`,
        `Customer: ${email}`,
        `Stripe session: ${session.id}`,
        `Books: ${product.books.join(", ")}`,
      ].join("\n"),
    },
    { idempotencyKey: `publisher-order-${session.id}` }
  );

  if (publisherNotice.error) {
    throw new Error(
      "Publisher digital order notification failed: " +
        publisherNotice.error.message
    );
  }

  const customerEmail = await resend.emails.send(
    {
      from: "Awakened Perspective Press <hello@awakenedperspectivepress.com>",
      to: [email],
      subject: "Your Conversations With My Inner Being eBook purchase",
      html: `
        <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;color:#071b33;line-height:1.6">
          <h1>Your eBooks are ready</h1>
          <p>Thank you for purchasing <strong>${htmlSafe(product.label)}</strong>.</p>
          <p>Your secure PDF download link${downloadLinks.length === 1 ? " is" : "s are"} below. Each link expires in seven days.</p>
          ${htmlLinks}
          <p>If you have trouble downloading a book, reply to this email for assistance.</p>
          <p>Awakened Perspective Press</p>
        </div>
      `,
      text: [
        "Your eBooks are ready.",
        `Thank you for purchasing ${product.label}.`,
        "Your secure PDF download links expire in seven days.",
        "",
        textLinks,
        "",
        "Awakened Perspective Press",
      ].join("\n"),
    },
    { idempotencyKey: `digital-delivery-${session.id}` }
  );

  if (customerEmail.error) {
    throw new Error(
      "Digital eBook delivery email failed: " +
        customerEmail.error.message
    );
  }

  await prisma.purchase.update({
    where: { stripeSessionId: session.id },
    data: { emailSentAt: new Date() },
  });

  console.info(
    "Digital eBook delivery email sent:",
    session.id,
    eventTime
  );
}

export async function POST(request: Request) {
  const signature = request.headers.get("stripe-signature");
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  const stripeSecretKey = process.env.STRIPE_SECRET_KEY;
  const resendApiKey = process.env.RESEND_API_KEY;

  if (!stripeSecretKey || !resendApiKey) {
    console.error("Stripe or Resend API configuration is missing.");

    return NextResponse.json(
      { error: "Payment processing is temporarily unavailable." },
      { status: 500 }
    );
  }

  const stripe = new Stripe(stripeSecretKey);
  const resend = new Resend(resendApiKey);

  if (!signature || !webhookSecret) {
    return NextResponse.json(
      { error: "Webhook configuration is incomplete." },
      { status: 400 }
    );
  }

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(
      await request.text(),
      signature,
      webhookSecret
    );
  } catch (error) {
    console.error("Stripe signature verification failed:", error);

    return NextResponse.json(
      { error: "Invalid webhook signature." },
      { status: 400 }
    );
  }

  if (event.type !== "checkout.session.completed") {
    return NextResponse.json({ received: true });
  }

  try {
    const session = event.data.object as Stripe.Checkout.Session;

    // Existing physical-book order processing.
    if (session.metadata?.order_type === "physical_book") {
      await processPhysicalOrder(session, stripe, resend);
      return NextResponse.json({ received: true });
    }

    // New digital eBook order processing.
    if (session.metadata?.order_type === "digital_ebook") {
      await processDigitalOrder(
        session,
        stripe,
        resend,
        event.created
      );

      return NextResponse.json({ received: true });
    }

    // Original Book 1 eBook checkout compatibility.
    if (
      session.payment_status !== "paid" ||
      session.mode !== "payment" ||
      session.metadata?.product !==
        "understanding-external-reflections-ebook"
    ) {
      return NextResponse.json({ received: true });
    }

    const email =
      session.customer_details?.email ?? session.customer_email;
    const priceId = process.env.STRIPE_PRICE_ID;
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;

    if (
      !email ||
      !priceId ||
      !siteUrl ||
      session.amount_total === null
    ) {
      throw new Error("Missing required checkout details.");
    }

    const lineItems = await stripe.checkout.sessions.listLineItems(
      session.id,
      { limit: 10 }
    );

    const correctItem = lineItems.data.some(
      (item) =>
        item.price?.id === priceId &&
        item.quantity === 1 &&
        item.amount_total === 799
    );

    if (
      !correctItem ||
      session.amount_total !== 799 ||
      session.currency !== "usd"
    ) {
      return NextResponse.json(
        { error: "Purchase verification failed." },
        { status: 400 }
      );
    }

    const { token, tokenHash } = createDownloadToken(session.id);

    const paymentIntentId =
      typeof session.payment_intent === "string"
        ? session.payment_intent
        : null;

    const purchase = await prisma.purchase.upsert({
      where: { stripeSessionId: session.id },
      create: {
        stripeSessionId: session.id,
        stripePaymentIntentId: paymentIntentId,
        email,
        amountPaid: session.amount_total,
        currency: session.currency,
        paymentStatus: "paid",
        downloadTokenHash: tokenHash,
        downloadExpiresAt: new Date(
          Date.now() + 7 * 24 * 60 * 60 * 1000
        ),
      },
      update: {
        stripePaymentIntentId: paymentIntentId,
        email,
        amountPaid: session.amount_total,
        currency: session.currency,
        paymentStatus: "paid",
      },
    });

    // Track the original Book 1 purchase.
    await sendMetaPurchaseEvent({
      email,
      sessionId: session.id,
      eventTime: event.created,
      value: 7.99,
      contentName: "Understanding External Reflections eBook",
      contentIds: ["understanding-external-reflections-ebook"],
      eventSourceUrl:
        `${siteUrl}/digital-collection`,
    });

    // Send the publisher order notification.
    const orderNotice = await resend.emails.send(
      {
        from: "Awakened Perspective Press <hello@awakenedperspectivepress.com>",
        to: [publisherEmail],
        replyTo: email,
        subject: "New eBook Order — Understanding External Reflections",
        html: `
          <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;color:#071b33;line-height:1.6">
            <h1>New eBook Order</h1>
            <p>A successful payment has been received.</p>
            <p><strong>Book:</strong> Understanding External Reflections: An Unorthodox Conversation</p>
            <p><strong>Amount paid:</strong> $7.99 USD</p>
            <p><strong>Customer email:</strong> ${htmlSafe(email)}</p>
            <p><strong>Stripe Checkout Session:</strong> ${htmlSafe(session.id)}</p>
            <p><strong>Payment status:</strong> Paid</p>
            <p>The customer download delivery workflow has been processed separately.</p>
            <p>Awakened Perspective Press</p>
          </div>
        `,
        text: [
          "New eBook Order",
          "",
          "Book: Understanding External Reflections: An Unorthodox Conversation",
          "Amount paid: $7.99 USD",
          `Customer email: ${email}`,
          `Stripe Checkout Session: ${session.id}`,
          "Payment status: Paid",
        ].join("\n"),
      },
      {
        idempotencyKey: `publisher-order-${session.id}`,
      }
    );

    if (orderNotice.error) {
      console.error(
        "Publisher order notification failed:",
        orderNotice.error
      );

      throw new Error(
        "Unable to send publisher order notification."
      );
    }

    console.info(
      "Publisher order notification processed for session:",
      session.id
    );

    // Do not resend the customer delivery email if already sent.
    if (purchase.emailSentAt) {
      return NextResponse.json({ received: true });
    }

    if (
      !purchase.downloadTokenHash ||
      !purchase.downloadExpiresAt
    ) {
      throw new Error(
        "Purchase download authorization is incomplete."
      );
    }

    const downloadUrl =
      `${siteUrl}/api/ebook-download?token=${encodeURIComponent(token)}`;

    const result = await resend.emails.send({
      from: "Awakened Perspective Press <hello@awakenedperspectivepress.com>",
      to: [email],
      subject: "Your Understanding External Reflections eBook",
      html: `
        <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;color:#071b33;line-height:1.6">
          <h1>Your eBook is ready</h1>
          <p>Thank you for purchasing <strong>Understanding External Reflections: An Unorthodox Conversation</strong>.</p>
          <p>Use the secure link below to download your PDF eBook. This link expires in seven days.</p>
          <p style="margin:28px 0">
            <a href="${downloadUrl}" style="background:#f2b24a;color:#071b33;padding:14px 22px;text-decoration:none;border-radius:8px;font-weight:bold">
              Download Your eBook
            </a>
          </p>
          <p>If you have trouble downloading your book, reply to this email for assistance.</p>
          <p>Awakened Perspective Press</p>
        </div>
      `,
    });

    if (result.error) {
      console.error("Resend delivery email failed:", result.error);

      throw new Error(
        "Unable to send the eBook delivery email."
      );
    }

    await prisma.purchase.update({
      where: { stripeSessionId: session.id },
      data: { emailSentAt: new Date() },
    });

    console.info(
      "eBook delivery email sent for session:",
      session.id
    );

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("Stripe webhook processing failed:", error);

    return NextResponse.json(
      { error: "Webhook processing failed." },
      { status: 500 }
    );
  }
}