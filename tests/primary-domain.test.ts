import assert from "node:assert/strict";
import test from "node:test";
import { NextRequest } from "next/server";
import { middleware } from "../middleware";
import { CANONICAL_HOST, CANONICAL_SITE_URL, WORKER_CUSTOM_DOMAIN_HOSTS } from "../lib/site-domains";
import { getSiteOrigin } from "../lib/site-url";

function request(host: string, path: string, method = "GET", extraHeaders: Record<string, string> = {}) {
  return middleware(new NextRequest(`https://${host}${path}`, { method, headers: {host, ...extraHeaders} }));
}

test("production aliases agree on the fixed HTTPS apex with existing, missing and incorrect configuration", () => {
  const previous = process.env.NEXT_PUBLIC_SITE_URL;
  try {
    for (const config of [undefined, "bad URL", "https://angelkisscreations.com", "http://www.anglkisscreations.ca", CANONICAL_SITE_URL]) {
      if (config === undefined) delete process.env.NEXT_PUBLIC_SITE_URL;
      else process.env.NEXT_PUBLIC_SITE_URL = config;
      assert.equal(getSiteOrigin(), CANONICAL_SITE_URL, String(config));
      for (const host of WORKER_CUSTOM_DOMAIN_HOSTS) {
        const path = "/shop/little-red-bag?color=red&tag=a&tag=b";
        const response = request(host, path);
        if (host === CANONICAL_HOST) assert.equal(response.headers.get("location"), null);
        else {
          assert.equal(response.status, 301);
          assert.equal(response.headers.get("location"), CANONICAL_SITE_URL + path);
        }
      }
    }
  } finally {
    if (previous === undefined) delete process.env.NEXT_PUBLIC_SITE_URL;
    else process.env.NEXT_PUBLIC_SITE_URL = previous;
  }
});

test("aliases redirect public entry points while account, checkout, callbacks and non-GET traffic stay on their original host", () => {
  const host = "angelkisscreations.com";
  for (const path of ["/","/shipping","/returns/","/privacy","/about","/shop","/gallery","/robots.txt","/sitemap.xml"]) {
    assert.equal(request(host, path, "HEAD").headers.get("location"), CANONICAL_SITE_URL + path);
  }
  for (const path of ["/api/products","/api/webhooks/paypal","/admin","/admin/orders","/checkout","/cart","/auth/callback","/_next/static/asset.css","/?code=fixture","/shop?token_hash=fixture","/?PayerID=fixture"]) {
    assert.equal(request(host, path).headers.get("location"), null, path);
  }
  assert.equal(request(host,"/shipping","POST").headers.get("location"),null);
  assert.equal(request(host,"/shop","GET",{authorization:"Bearer synthetic"}).headers.get("location"),null);
  for (const host of ["preview.example.test","angelkiss-preview.workers.dev","localhost"]) {
    assert.equal(request(host,"/shipping").headers.get("location"),null,host);
  }
});

test("an extra owned legacy alias is supported without redirecting local or provider previews", () => {
  const previous = process.env.LEGACY_SITE_HOSTS;
  try {
    process.env.LEGACY_SITE_HOSTS = "old.example.test,localhost,127.0.0.1,preview.workers.dev,preview.pages.dev";
    assert.equal(request("old.example.test", "/gallery").headers.get("location"), CANONICAL_SITE_URL + "/gallery");
    for (const host of ["localhost", "127.0.0.1", "preview.workers.dev", "preview.pages.dev"]) {
      assert.equal(request(host, "/gallery").headers.get("location"), null);
    }
  } finally {
    if (previous === undefined) delete process.env.LEGACY_SITE_HOSTS;
    else process.env.LEGACY_SITE_HOSTS = previous;
  }
});
