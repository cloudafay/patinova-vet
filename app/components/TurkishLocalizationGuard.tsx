'use client';

import { useEffect } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { translateTurkishUiText } from '../lib/turkish-localization';

const ignoredTags = new Set(['SCRIPT', 'STYLE', 'CODE', 'PRE', 'TEXTAREA']);
const translatedAttributes = ['placeholder', 'title', 'aria-label', 'alt'];

function shouldSkipNode(node: Node) {
  const parent = node.parentElement;
  return !parent || ignoredTags.has(parent.tagName);
}

function translateTextNode(node: Text) {
  if (shouldSkipNode(node) || !/[A-Za-z]/.test(node.nodeValue || '')) {
    return;
  }

  const translated = translateTurkishUiText(node.nodeValue || '');
  if (translated !== node.nodeValue) {
    node.nodeValue = translated;
  }
}

function translateElementAttributes(element: Element) {
  if (ignoredTags.has(element.tagName)) {
    return;
  }

  for (const attribute of translatedAttributes) {
    const value = element.getAttribute(attribute);
    if (!value || !/[A-Za-z]/.test(value)) {
      continue;
    }

    const translated = translateTurkishUiText(value);
    if (translated !== value) {
      element.setAttribute(attribute, translated);
    }
  }
}

function translateTree(root: ParentNode) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let node = walker.nextNode();

  while (node) {
    translateTextNode(node as Text);
    node = walker.nextNode();
  }

  if (root instanceof Element) {
    translateElementAttributes(root);
  }

  root.querySelectorAll?.('[placeholder], [title], [aria-label], img[alt]').forEach(translateElementAttributes);
}

function translateDialogMessage(message?: unknown) {
  return typeof message === 'string' ? translateTurkishUiText(message) : message;
}

export default function TurkishLocalizationGuard() {
  const { currentLanguage } = useLanguage();

  useEffect(() => {
    if (currentLanguage !== 'tr') {
      return;
    }

    const originalAlert = window.alert.bind(window);
    const originalConfirm = window.confirm.bind(window);

    window.alert = (message?: unknown) => {
      originalAlert(translateDialogMessage(message));
    };
    window.confirm = (message?: string) => {
      return originalConfirm(translateDialogMessage(message) as string | undefined);
    };

    let frame = 0;
    const scheduleTranslate = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => translateTree(document.body));
    };

    scheduleTranslate();

    const observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        if (mutation.type === 'characterData') {
          translateTextNode(mutation.target as Text);
        } else if (mutation.type === 'attributes' && mutation.target instanceof Element) {
          translateElementAttributes(mutation.target);
        } else {
          scheduleTranslate();
        }
      }
    });

    observer.observe(document.body, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: translatedAttributes,
    });

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.alert = originalAlert;
      window.confirm = originalConfirm;
    };
  }, [currentLanguage]);

  return null;
}
