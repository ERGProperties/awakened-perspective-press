import { NextResponse } from "next/server";
import Stripe from "stripe";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DIGITAL_PRODUCTS: Record<
  string,
  {
    env: string;
    name: string;
    cents: number;
    books: string[];
  }
> = {
  "understanding-external-reflections-ebook": {
    env: "STRIPE_PRICE_ID_UER_EBOOK",
    name: "Understanding External Reflections — eBook",
    cents: 799,
    books: ["understanding-external-reflections"],
  },
  "abundance-abounds-ebook": {
    env: "STRIPE_PRICE_ID_ABUNDANCE_EBOOK",
    name: "Abundance Abounds — eBook",
    cents: 799,
    books: ["abundance-abounds"],
  },
  "finding-greatest-joy-ebook": {
    env: "STRIPE_PRICE_ID_FINDING_JOY_EBOOK",
    name: "Finding Greatest Joy — eBook",
    cents: 799,
    books: ["finding-greatest-joy"],
  },
  "complete-digital-collection": {
    env: "STRIPE_PRICE_ID_DIGITAL_COLLECTION",
    name: "Conversations With My Inner Being — Complete Digital Collection",
    cents: 1499,
    books: [
      "understanding-external-reflections",
      "abundance-abounds",
      "finding-greatest-joy",
    ],
  },
};

export async function POST(request: Request) {
  try {
    const secretKey = process.env.STRIPE_SECRET_KEY;
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;

    if (!secretKey || !siteUrl) {
      return NextResponse.json(
        { error: "Checkout is temporarily unavailable." },
        { status: 500 }
      );
    }

    const body = await request.json();
    const productKey =
      typeof body.product === "string" ? body.product : "";
    const product = DIGITAL_PRODUCTS[productKey];

    if (!product) {
      return NextResponse.json(
        { error: "Please select a valid eBook." },
        { status: 400 }
      );
    }

    const priceId = process.env[product.env];

    if (!priceId) {
      console.error(`Missing Stripe price configuration: ${product.env}`);
      return NextResponse.json(
        { error: "This product is temporarily unavailable." },
        { status: 503 }
      );
    }

    const stripe = new Stripe(secretKey);
    const price = await stripe.prices.retrieve(priceId);

    if (
      !price.active ||
      price.type !== "one_time" ||
      price.currency !== "usd" ||
      price.unit_amount !== product.cents
    ) {
      console.error("Digital product Stripe price validation failed:", productKey);
      return NextResponse.json(
        { error: "This product is temporarily unavailable." },
        { status: 503 }
      );
    }

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      line_items: [{ price: priceId, quantity: 1 }],
      billing_address_collection: "auto",
      customer_creation: "always",
      allow_promotion_codes: false,
      success_url: `${siteUrl}/digital-collection/thank-you?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${siteUrl}/digital-collection`,
      metadata: {
        order_type: "digital_ebook",
        product: productKey,
        product_name: product.name,
        digital_books: product.books.join(","),
      },
      payment_intent_data: {
        metadata: {
          order_type: "digital_ebook",
          product: productKey,
          product_name: product.name,
          digital_books: product.books.join(","),
        },
      },
    });

    return NextResponse.json({ url: session.url });
  } catch (error) {
    console.error("Digital checkout creation failed:", error);
    return NextResponse.json(
      { error: "Unable to start checkout. Please try again." },
      { status: 500 }
    );
  }
}