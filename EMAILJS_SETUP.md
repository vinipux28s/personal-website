# EmailJS Professional Setup Guide

## 🚀 Complete Setup Steps

### Step 1: Create EmailJS Account
1. Go to [https://www.emailjs.com/](https://www.emailjs.com/)
2. Click **"Sign Up"** (top right)
3. Use your GitHub account or email for quick signup
4. Confirm your email address

---

### Step 2: Add Email Service
1. Go to **Dashboard** → **Email Services**
2. Click **"Add New Service"**
3. Choose your email provider:
   - **Gmail** (Recommended for personal portfolios)
   - **Outlook/Hotmail**
   - **Yahoo**
   - Or custom SMTP

#### For Gmail (Recommended):
1. Select **Gmail**
2. Click **"Connect Account"**
3. Sign in with your Google account
4. Allow EmailJS permissions
5. Service will show as **"Connected"**
6. **Copy the Service ID** (e.g., `service_abc123xyz`)

**Pro Tip:** Use your professional email (oleksandr.vinichenko@gmail.com) so responses come from YOU, not a generic service.

---

### Step 3: Create Email Template

1. Go to **Dashboard** → **Email Templates**
2. Click **"Create New Template"**
3. **Template Name:** `portfolio_contact_form`

#### Email Template Configuration:

**Subject Line:**
```
New Contact: {{subject}} - {{from_name}}
```

**Content (Professional Template):**
```html
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    body { font-family: 'Inter', -apple-system, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: linear-gradient(135deg, #0070f3 0%, #00c3ff 100%); color: white; padding: 30px; border-radius: 12px 12px 0 0; }
    .header h1 { margin: 0; font-size: 24px; }
    .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 12px 12px; }
    .field { margin-bottom: 20px; }
    .label { font-weight: 600; color: #0070f3; font-size: 12px; text-transform: uppercase; letter-spacing: 0.5px; }
    .value { margin-top: 5px; padding: 12px; background: white; border-radius: 8px; border-left: 3px solid #0070f3; }
    .message-box { background: white; padding: 20px; border-radius: 8px; margin-top: 10px; border: 1px solid #e0e0e0; }
    .footer { text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd; font-size: 12px; color: #999; }
    .button { display: inline-block; background: #0070f3; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; margin-top: 15px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>📧 New Portfolio Contact</h1>
      <p style="margin: 5px 0 0 0; opacity: 0.9;">Someone wants to connect with you!</p>
    </div>
    
    <div class="content">
      <div class="field">
        <div class="label">From</div>
        <div class="value"><strong>{{from_name}}</strong></div>
      </div>
      
      <div class="field">
        <div class="label">Email Address</div>
        <div class="value">
          <a href="mailto:{{from_email}}" style="color: #0070f3; text-decoration: none;">{{from_email}}</a>
        </div>
      </div>
      
      <div class="field">
        <div class="label">Subject</div>
        <div class="value">{{subject}}</div>
      </div>
      
      <div class="field">
        <div class="label">Message</div>
        <div class="message-box">{{message}}</div>
      </div>
      
      <a href="mailto:{{from_email}}" class="button">📧 Reply to {{from_name}}</a>
    </div>
    
    <div class="footer">
      <p>Sent via your portfolio contact form at logic-command-center.com</p>
      <p>Received on {{reply_to_date}}</p>
    </div>
  </div>
</body>
</html>
```

**Settings:**
- **To Email:** `{{to_name}}` (auto-filled from form)
- **From Name:** `Portfolio Contact Form`
- **From Email:** Your verified email (e.g., oleksandr.vinichenko@gmail.com)
- **Reply-To:** `{{from_email}}` (sender's email - important!)

4. Click **"Save"**
5. **Copy the Template ID** (e.g., `template_xyz789abc`)

---

### Step 4: Create Auto-Reply Template (Optional but Professional)

1. Create **another template** named `portfolio_auto_reply`
2. This sends instant confirmation to the person who contacted you

**Subject:**
```
Thanks for reaching out, {{from_name}}! 🚀
```

**Content:**
```html
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    body { font-family: 'Inter', -apple-system, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: linear-gradient(135deg, #0070f3 0%, #00c3ff 100%); color: white; padding: 40px; border-radius: 12px; text-align: center; }
    .emoji { font-size: 48px; margin-bottom: 10px; }
    .content { padding: 30px; }
    .signature { margin-top: 30px; padding-top: 20px; border-top: 2px solid #f0f0f0; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="emoji">✅</div>
      <h1 style="margin: 0;">Message Received!</h1>
    </div>
    
    <div class="content">
      <p>Hey {{from_name}},</p>
      
      <p>Thanks for taking the time to reach out! I've received your message about <strong>"{{subject}}"</strong> and I'm excited to connect.</p>
      
      <p>I typically respond within <strong>24 hours</strong> (often much faster). I'll review your message and get back to you with a thoughtful response soon.</p>
      
      <p>In the meantime, feel free to:</p>
      <ul>
        <li>📅 <a href="https://calendly.com/oleksandr-vinichenko" style="color: #0070f3;">Schedule a meeting</a> directly</li>
        <li>💼 Check out my <a href="https://github.com/vinipux28" style="color: #0070f3;">GitHub projects</a></li>
        <li>📄 Download my <a href="https://your-portfolio.com/cv.pdf" style="color: #0070f3;">CV/Resume</a></li>
      </ul>
      
      <div class="signature">
        <p style="margin-bottom: 5px;"><strong>Best regards,</strong></p>
        <p style="margin: 0; color: #0070f3; font-weight: 600;">Oleksandr Vinichenko</p>
        <p style="margin: 5px 0 0 0; font-size: 14px; color: #666;">Full-Stack Developer | Burgas, Bulgaria</p>
      </div>
    </div>
  </div>
</body>
</html>
```

**Settings:**
- **To Email:** `{{from_email}}` (sender gets this)
- **From Name:** `Oleksandr Vinichenko`
- **From Email:** Your email
- **Reply-To:** Your email

---

### Step 5: Get Your Public Key

1. Go to **Dashboard** → **Account**
2. Scroll to **"General"** section
3. **Copy your Public Key** (e.g., `user_DEF456GHI789JKL`)

---

### Step 6: Configure Environment Variables

1. In your project root `LogicCommandCenter.Client/`, create a `.env` file:

```bash
# Copy from .env.example
cp .env.example .env
```

2. Edit `.env` and add your credentials:

```env
VITE_EMAILJS_SERVICE_ID=service_abc123xyz
VITE_EMAILJS_TEMPLATE_ID=template_xyz789abc
VITE_EMAILJS_PUBLIC_KEY=user_DEF456GHI789JKL
```

3. **NEVER commit `.env`** to git (already in .gitignore)

---

### Step 7: Test Your Setup

1. Restart your dev server:
```bash
npm run dev
```

2. Open http://localhost:5173
3. Scroll to footer → Click **"Quick Contact"**
4. Fill out form with your own email
5. Submit and check:
   - ✅ Main email arrives in your inbox
   - ✅ Auto-reply arrives at sender's email (if configured)
   - ✅ Success animation shows in modal

---

## 🛡️ Built-in Protection Features

Your implementation includes:

### Rate Limiting:
- **10 minutes** cooldown between submissions (same browser)
- **5 messages per day** max (per browser)
- **15 messages per month** max (per browser)
- Stored in localStorage (survives page refresh)

### Spam Protection:
- **Honeypot field** (invisible to humans, catches bots)
- **EmailJS reCAPTCHA** (enable in dashboard settings)
- **Client-side validation** (required fields)

### Expected Usage:
- With these limits, max theoretical usage: **~60 emails/month**
- Well within EmailJS free tier (200/month)
- Serious contacts won't be affected
- Spam/abuse automatically blocked

---

## 📊 Monitoring & Analytics

### EmailJS Dashboard:
1. Go to **Dashboard** → **Email Services**
2. View monthly usage graph
3. See delivery statistics
4. Check failed sends

### Best Practices:
- Check dashboard weekly during first month
- If approaching 150 emails/month, tighten rate limits
- Enable email notifications for failed sends
- Consider upgrading to paid plan ($7/mo) if portfolio goes viral

---

## 🎨 Customization Tips

### Personalize Templates:
- Add your logo to email header
- Match colors to portfolio theme (#0070f3)
- Include social media links
- Add portfolio screenshots

### Upgrade Auto-Reply:
- Include recent blog posts
- Add calendar availability
- Link to case studies
- Personalize by message type (job/project/collab)

---

## ⚠️ Important Security Notes

1. **Public Key is PUBLIC** - Safe to expose in client code
2. **Never expose Private Key** - Keep server-side only
3. **Environment variables** - Use `.env` for local, Vercel/Netlify env vars for production
4. **Rate limiting** - Already implemented, don't remove it

---

## 🚀 Production Deployment

### Vercel/Netlify:
1. Add environment variables in dashboard:
   - `VITE_EMAILJS_SERVICE_ID`
   - `VITE_EMAILJS_TEMPLATE_ID`
   - `VITE_EMAILJS_PUBLIC_KEY`

2. Redeploy site

3. Test production contact form

---

## 📈 Upgrade Path

When to upgrade EmailJS ($7/month):

- ✅ Portfolio getting 150+ contacts/month
- ✅ Need branded emails (remove EmailJS footer)
- ✅ Want advanced analytics
- ✅ Need priority support
- ✅ Require custom SMTP server

**Free tier is sufficient for 99% of portfolios.**

---

## ✅ Success Checklist

- [ ] EmailJS account created
- [ ] Gmail service connected
- [ ] Contact form template created
- [ ] Auto-reply template created (optional)
- [ ] Public key copied
- [ ] `.env` file configured
- [ ] Test email sent successfully
- [ ] Auto-reply received (if configured)
- [ ] Rate limiting tested (try submitting twice quickly)
- [ ] Honeypot spam protection confirmed (inspect element)

---

**Questions? Check EmailJS docs:** https://www.emailjs.com/docs/

**Your implementation is production-ready with professional spam protection!** 🎉
