import ReplayKit
import Speech

// Capture only this app's playback audio. No microphone input is requested.
@MainActor final class Captions {
    private var request:SFSpeechAudioBufferRecognitionRequest?
    private var task:SFSpeechRecognitionTask?
    private var session=UUID()
    private var rotate:Timer?
    private var pending:Line?
    private var settle:Timer?
    private var deliver:((Line)->Void)?
    private var recorder:RPScreenRecorder?
    func start(locale:String,position:@escaping ()->Double,onLine:@escaping(Line)->Void,onError:@escaping(String)->Void) async throws {
        stop();let id=session
        let permission=await withCheckedContinuation{ continuation in
            SFSpeechRecognizer.requestAuthorization{ continuation.resume(returning:$0) }
        }
        guard session==id else{throw CancellationError()}
        guard permission == .authorized,let recognizer=SFSpeechRecognizer(locale:Locale(identifier:locale)),
              recognizer.supportsOnDeviceRecognition,recognizer.isAvailable else{throw Failure("此设备或语言暂不可用本机识别，请确认系统语音语言包已下载")}
        let recorder=RPScreenRecorder.shared();self.recorder=recorder
        guard recorder.isAvailable else{throw Failure("当前设备无法采集播放音轨，可使用网站字幕")}
        recorder.isMicrophoneEnabled=false
        deliver=onLine
        var packetOrigin:Double?
        func listen(){
            if let line=pending {onLine(line);pending=nil}
            task?.cancel();request?.endAudio()
            let audio=SFSpeechAudioBufferRecognitionRequest();audio.requiresOnDeviceRecognition=true;audio.shouldReportPartialResults=true
            request=audio;packetOrigin=nil;var emitted=0,pendingEnd=0
            var changedAt=Date()
            settle?.invalidate()
            settle=Timer.scheduledTimer(withTimeInterval:0.2,repeats:true){[weak self] _ in Task{@MainActor in
                guard let self,self.session==id,self.request===audio,let line=self.pending,
                      Date().timeIntervalSince(changedAt)>=0.7,position()>=line.endMs+500 else{return}
                onLine(line);emitted=max(emitted,pendingEnd);self.pending=nil
            }}
            task=recognizer.recognitionTask(with:audio){[weak self] result,error in
                Task { @MainActor in
                    guard let self,self.session==id,self.request===audio else{return}
                    if let result=result,let origin=packetOrigin {
                        let parts=result.bestTranscription.segments;var first=emitted
                        for i in emitted..<max(emitted,parts.count) {
                            let part=parts[i],next=i+1
                            let end=part.timestamp+part.duration
                            let boundary=next<parts.count && (parts[next].timestamp-end>0.32 || end-parts[first].timestamp>=4)
                            let snippet=(result.bestTranscription.formattedString as NSString)
                            let begin=parts[first].substringRange.location,last=NSMaxRange(part.substringRange)
                            guard begin<=last,last<=snippet.length else{continue}
                            let text=snippet.substring(with:NSRange(location:begin,length:last-begin))
                            let line=Line(startMs:origin+parts[first].timestamp*1000,endMs:origin+end*1000,text:text)
                            if self.pending?.text != line.text || self.pending?.endMs != line.endMs {changedAt=Date()}
                            self.pending=line;pendingEnd=next
                            if boundary || result.isFinal && next==parts.count {onLine(line);emitted=next;first=next;self.pending=nil}
                        }
                    }
                    if let error=error {onError(error.localizedDescription)}
                }
            }
        }
        listen()
        do {
            try await withCheckedThrowingContinuation{ (continuation:CheckedContinuation<Void,Error>) in
                recorder.startCapture(handler:{[weak self] sample,type,error in
                    if let error=error {Task{@MainActor in if self?.session==id{onError(error.localizedDescription)}};return}
                    guard type == .audioApp,CMSampleBufferDataIsReady(sample) else{return}
                    Task{@MainActor in if self?.session==id{if packetOrigin==nil{packetOrigin=position()};self?.request?.appendAudioSampleBuffer(sample)}}
                },completionHandler:{error in
                    if let error=error {continuation.resume(throwing:error)}else{continuation.resume()}
                })
            }
        }catch{stop();throw error}
        guard id==session else{if recorder.isRecording{recorder.stopCapture{_ in}};throw CancellationError()}
        rotate=Timer.scheduledTimer(withTimeInterval:48,repeats:true){_ in Task{@MainActor in if id==self.session{listen()}}}
    }
    func stop(){
        if let line=pending {deliver?(line)};pending=nil;deliver=nil
        session=UUID();settle?.invalidate();settle=nil;rotate?.invalidate();rotate=nil;task?.cancel();task=nil;request?.endAudio();request=nil
        if let recorder=recorder,recorder.isRecording{recorder.stopCapture{_ in}};recorder=nil
    }
}
