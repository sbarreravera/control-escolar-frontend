import { AfterViewChecked, Directive, ElementRef, inject, input, OnDestroy } from '@angular/core';
import { FeedbackService } from './feedback.service';

@Directive({selector:'[appFeedback]',standalone:true})
export class FeedbackDirective implements AfterViewChecked, OnDestroy {
  readonly appFeedback=input.required<'success'|'error'|'warning'|'info'>();
  private readonly element=inject(ElementRef<HTMLElement>);
  private readonly feedback=inject(FeedbackService);
  private previous='';
  private destroyed=false;

  ngAfterViewChecked():void {
    const text=this.element.nativeElement.textContent?.trim() ?? '';
    if(text===this.previous) return;
    this.previous=text;
    if(text) queueMicrotask(()=>{
      if(!this.destroyed && this.previous===text) this.feedback.notify(this.appFeedback(),text);
    });
  }
  ngOnDestroy():void { this.destroyed=true; }
}
