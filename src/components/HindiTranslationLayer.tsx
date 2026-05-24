import { useEffect } from "react";
import { useApp } from "../context/AppContext";
import { hiTranslations } from "../i18n";

const translatedNodes = new WeakMap<Text, string>();

function translateTextNode(node: Text, language: "English" | "Hindi") {
  const original = translatedNodes.get(node) ?? node.nodeValue ?? "";
  if (!translatedNodes.has(node)) {
    translatedNodes.set(node, original);
  }

  if (language === "English") {
    if (node.nodeValue !== original) {
      node.nodeValue = original;
    }
    return;
  }

  const trimmed = original.trim();
  if (!trimmed) {
    return;
  }

  const translated = hiTranslations[trimmed];
  if (!translated) {
    return;
  }

  node.nodeValue = original.replace(trimmed, translated);
}

function translateAttributes(element: Element, language: "English" | "Hindi") {
  const attributes = ["placeholder", "aria-label", "title"];

  attributes.forEach((attribute) => {
    const originalKey = `data-original-${attribute}`;
    const original = element.getAttribute(originalKey) ?? element.getAttribute(attribute);
    if (!original) {
      return;
    }

    if (!element.hasAttribute(originalKey)) {
      element.setAttribute(originalKey, original);
    }

    if (language === "English") {
      element.setAttribute(attribute, original);
      return;
    }

    element.setAttribute(attribute, hiTranslations[original.trim()] ?? original);
  });
}

function translateRoot(root: ParentNode, language: "English" | "Hindi") {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      const parent = node.parentElement;
      if (!parent || ["SCRIPT", "STYLE", "NOSCRIPT", "IFRAME"].includes(parent.tagName)) {
        return NodeFilter.FILTER_REJECT;
      }
      return NodeFilter.FILTER_ACCEPT;
    },
  });

  const nodes: Text[] = [];
  while (walker.nextNode()) {
    nodes.push(walker.currentNode as Text);
  }

  nodes.forEach((node) => translateTextNode(node, language));
  root.querySelectorAll?.("[placeholder], [aria-label], [title]").forEach((element) => translateAttributes(element, language));
}

export function HindiTranslationLayer() {
  const { language } = useApp();

  useEffect(() => {
    translateRoot(document.body, language);

    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        mutation.addedNodes.forEach((node) => {
          if (node.nodeType === Node.TEXT_NODE) {
            translateTextNode(node as Text, language);
          }

          if (node.nodeType === Node.ELEMENT_NODE) {
            translateRoot(node as Element, language);
          }
        });
      });
    });

    observer.observe(document.body, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [language]);

  return null;
}
