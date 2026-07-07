package com.example;

import com.example.util.MathUtil;

public class Greeter {

  private final String name;

  public Greeter(String name) {
    this.name = name;
  }

  public String greet(int times) {
    StringBuilder sb = new StringBuilder();
    for (int i = 0; i < MathUtil.clamp(times, 1, 10); i++) {
      sb.append("Hello, ").append(name).append("!\n");
    }
    return sb.toString();
  }

  /** Inner class so extraction of Foo$Inner.class files is exercised. */
  public static class Formal extends Greeter {
    public Formal(String name) {
      super("Dear " + name);
    }
  }
}
