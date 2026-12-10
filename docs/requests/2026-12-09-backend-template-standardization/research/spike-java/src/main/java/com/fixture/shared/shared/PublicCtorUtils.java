package com.fixture.shared.shared;

/** Fixture vi phạm một nửa: class final nhưng constructor public. */
public final class PublicCtorUtils {
  public PublicCtorUtils() {}

  public static String trim(String s) {
    return s.trim();
  }
}
