import { useEffect } from 'react';

interface SeoMetaConfig {
  title: string;
  description: string;
  canonical?: string;
  robots?: string;
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
  ogType?: 'website' | 'article';
  jsonLd?: Array<Record<string, unknown>>;
}

function upsertMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

export function useDocumentSeo(config: SeoMetaConfig, enabled = true) {
  useEffect(() => {
    if (!enabled) return;
    document.title = config.title;
    upsertMeta('name', 'description', config.description);
    upsertMeta('name', 'robots', config.robots || 'index,follow');
    upsertMeta('property', 'og:site_name', 'Online Manipal');
    upsertMeta('property', 'og:title', config.ogTitle || config.title);
    upsertMeta('property', 'og:description', config.ogDescription || config.description);
    upsertMeta('property', 'og:type', config.ogType || 'website');
    upsertMeta('name', 'twitter:title', config.ogTitle || config.title);
    upsertMeta('name', 'twitter:description', config.ogDescription || config.description);
    if (config.ogImage) {
      const absImage = config.ogImage.startsWith('http')
        ? config.ogImage
        : `${window.location.origin}${config.ogImage.startsWith('/') ? '' : '/'}${config.ogImage}`;
      upsertMeta('property', 'og:image', absImage);
      upsertMeta('name', 'twitter:image', absImage);
    }

    const canonicalHref = config.canonical || `${window.location.origin}${window.location.pathname}`;
    upsertMeta('property', 'og:url', canonicalHref);
    let canonicalLink = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!canonicalLink) {
      canonicalLink = document.createElement('link');
      canonicalLink.rel = 'canonical';
      document.head.appendChild(canonicalLink);
    }
    canonicalLink.href = canonicalHref;

    // Clean up prior injected JSON-LD tags
    document.head
      .querySelectorAll('script[data-cms-jsonld="true"]')
      .forEach((node) => node.remove());

    if (config.jsonLd && config.jsonLd.length > 0) {
      for (const schemaObj of config.jsonLd) {
        const script = document.createElement('script');
        script.type = 'application/ld+json';
        script.setAttribute('data-cms-jsonld', 'true');
        script.textContent = JSON.stringify(schemaObj);
        document.head.appendChild(script);
      }
    }
  }, [
    enabled,
    config.title,
    config.description,
    config.canonical,
    config.robots,
    config.ogTitle,
    config.ogDescription,
    config.ogImage,
    config.ogType,
    config.jsonLd,
  ]);
}
