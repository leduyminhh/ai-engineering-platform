package com.fixture.shared.shared;

/** Fixture vi phạm một nửa: constructor private nhưng class không final. */
public class NonFinalUtils {
  private NonFinalUtils() {}

  public static String trim(String s) {
    return s.trim();
  }
}
