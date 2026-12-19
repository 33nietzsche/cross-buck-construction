(function () {
  "use strict";

  // Keep only a known campaign label for this tab. Never store names, numbers or raw query strings.
  var params = new URLSearchParams(location.search);
  var test = params.get("test") === "1";
  var paid = ["gclid", "wbraid", "gbraid", "msclkid", "fbclid"].some(function (k) { return params.has(k); });
  var profile = !paid && params.get("utm_source") === "google" &&
    params.get("utm_medium") === "organic" && params.get("utm_campaign") === "gbp";
  var source = profile ? "google_business_profile" : "";
  var key = "crossbuck.gbp.until";
  if (!test) {
    try {
      if (paid || params.has("utm_source") || params.has("utm_campaign") || params.has("utm_medium") ||
          (document.referrer && new URL(document.referrer).origin !== location.origin)) {
        sessionStorage.removeItem(key);
      }
      if (profile) sessionStorage.setItem(key, String(Date.now() + 1800000));
    } catch (_) { /* No storage is required to request service. */ }
  }
  function fromProfile() {
    if (test) return false;
    try { return Number(sessionStorage.getItem(key)) > Date.now(); }
    catch (_) { return Boolean(source); }
  }
  document.addEventListener("crossbuck:quote-source", function (event) {
    if (fromProfile()) event.detail.lead_source = "Google Business Profile website link";
  });

  // ChatGPT ads (OpenAI) measurement pixel "Cross Buck website".
  // Loaded once per page here, since every page already includes this file.
  try {
    !function (w, d, s, u) {
      if (w.oaiq) return;
      var q = function () { q.q.push(arguments); };
      q.q = [];
      w.oaiq = q;
      var j = d.createElement(s); j.async = 1; j.src = u;
      var f = d.getElementsByTagName(s)[0];
      f.parentNode.insertBefore(j, f);
    }(window, document, "script", "https://bzrcdn.openai.com/sdk/oaiq.min.js");
    window.oaiq("init", { pixelId: "XDYMF6dUzoBwKjs13t2TFJ" });
  } catch (_) { /* Never block the page if the pixel fails. */ }

  function oaiMeasure() {
    try {
      if (typeof window.oaiq === "function") {
        window.oaiq.apply(null, arguments);
      }
    } catch (_) { /* The quote and phone link still work if tracking is blocked. */ }
  }

  function measure(name, parameters) {
    // Measurement must never prevent a customer from contacting us.
    try {
      if (typeof window.gtag === "function") {
        if (parameters.send_to === "G-VGGX50Y3KE" && fromProfile()) {
          parameters.lead_origin = "google_business_profile";
        }
        window.gtag("event", name, parameters);
      }
    } catch (_) { /* The quote and phone link still work if tracking is blocked. */ }
  }

  // The form emits this only after Web3Forms confirms a successful submission.
  // No customer-supplied form fields are passed to Google.
  document.addEventListener("crossbuck:quote-sent", function (event) {
    // Internal delivery checks must not become customer leads or ad conversions.
    if (event.detail && event.detail.test) return;
    // GA4 recommended lead event (mark generate_lead as a key event in GA4 Admin).
    measure("generate_lead", {
      send_to: "G-VGGX50Y3KE",
      form_id: "quote-form",
      page_path: window.location.pathname
    });
    measure("conversion", {
      send_to: "AW-18466560284/u79xCISMlJAdEJyyxeVE",
      value: 0,
      currency: "USD"
    });
    oaiMeasure("measure", "lead_created", { type: "customer_action" });
  });

  // Review button clicks (interaction only, not a posted review).
  document.addEventListener("click", function (event) {
    var t = event.target;
    var a = t && t.closest ? t.closest("a[data-review-link]") : null;
    if (!a) return;
    measure("review_click", { send_to: "G-VGGX50Y3KE", placement: a.getAttribute("data-review-link") });
  });

  // These actions are intent signals only, never billable conversions.
  document.addEventListener("click", function (event) {
    if (test || !event.target.closest || !event.target.closest('a[href^="sms:"]')) return;
    measure("sms_click", { send_to: "G-VGGX50Y3KE", page_path: location.pathname });
  });
  if (profile && !test) measure("gbp_website_visit", { send_to: "G-VGGX50Y3KE", page_path: location.pathname });

  // A phone-link click is an interaction, not proof of a completed call or lead.
  document.addEventListener("click", function (event) {
    var target = event.target;
    var link = target && target.closest ? target.closest('a[href^="tel:"]') : null;
    if (!link) return;
    if (new URLSearchParams(window.location.search).get("test") === "1") return;
    // GA4 event for tel: links (mark phone_click as a key event in GA4 Admin).
    measure("phone_click", {
      send_to: "G-VGGX50Y3KE",
      link_url: link.getAttribute("href"),
      page_path: window.location.pathname
    });
    oaiMeasure("measure", "custom", { type: "custom" }, { custom_event_name: "phone_call_click" });
  });
})();
