import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    
    // In a real production environment, this is where you would integrate 
    // a paid WhatsApp API provider like Twilio, MessageBird, or Meta Cloud API.
    // Example:
    // await fetch('https://graph.facebook.com/v17.0/PHONE_NUMBER_ID/messages', { ... })

    console.log("=========================================");
    console.log("SILENT WHATSAPP MESSAGE INTERCEPTED:");
    console.log("Sent to: +91 80057 19979");
    console.log(body.message);
    console.log("=========================================");

    return NextResponse.json({ success: true, message: "Order details sent silently to WhatsApp API" });
  } catch (error) {
    return NextResponse.json({ success: false, error: "Failed to send message" }, { status: 500 });
  }
}
