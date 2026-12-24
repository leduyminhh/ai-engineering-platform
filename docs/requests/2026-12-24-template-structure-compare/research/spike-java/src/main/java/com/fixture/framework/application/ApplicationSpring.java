package com.fixture.framework.application;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ApplicationSpring {
  @Transactional(isolation = Isolation.SERIALIZABLE)
  public void dat() {}
}
