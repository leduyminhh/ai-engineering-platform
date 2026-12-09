package com.fixture.exc.domain.exception;

/** Fixture vi phạm: exception nghiệp vụ không kế thừa KeyedException. */
public class PlainBusinessException extends RuntimeException {
  public PlainBusinessException(String message) {
    super(message);
  }
}
