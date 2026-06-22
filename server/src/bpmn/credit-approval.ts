/**
 * Credit Approval Process — the flagship seed diagram that drives the success
 * scenario. Four role stages (Credit Manager → Risk Manager → Department Head →
 * Lawyer), each followed by an exclusive gateway whose "Rejected" branch ends
 * the process. Roles are encoded with camunda:candidateGroups; routing is fully
 * described by the diagram. DI is included so bpmn-js renders it as-is.
 *
 * Note: "Credit Manager Review" and "Department Head Approval" both target the
 * `manager` role — the engine assigns them to two different managers, which is
 * exactly how duplicate-assignment protection is demonstrated end-to-end.
 */
export const CREDIT_APPROVAL_BPMN = `<?xml version="1.0" encoding="UTF-8"?>
<bpmn:definitions xmlns:bpmn="http://www.omg.org/spec/BPMN/20100524/MODEL" xmlns:bpmndi="http://www.omg.org/spec/BPMN/20100524/DI" xmlns:dc="http://www.omg.org/spec/DD/20100524/DC" xmlns:di="http://www.omg.org/spec/DD/20100524/DI" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:camunda="http://camunda.org/schema/1.0/bpmn" id="Definitions_credit_approval" targetNamespace="http://bpmn.io/schema/bpmn">
  <bpmn:process id="Process_credit_approval" name="Credit Approval Process" isExecutable="true">
    <bpmn:startEvent id="StartEvent_1" name="Application Received">
      <bpmn:outgoing>Flow_start</bpmn:outgoing>
    </bpmn:startEvent>
    <bpmn:userTask id="Task_CreditManager" name="Credit Manager Review" camunda:candidateGroups="manager">
      <bpmn:incoming>Flow_start</bpmn:incoming>
      <bpmn:outgoing>Flow_cm_gw</bpmn:outgoing>
    </bpmn:userTask>
    <bpmn:exclusiveGateway id="Gateway_1" name="Approved?">
      <bpmn:incoming>Flow_cm_gw</bpmn:incoming>
      <bpmn:outgoing>Flow_gw1_approve</bpmn:outgoing>
      <bpmn:outgoing>Flow_gw1_reject</bpmn:outgoing>
    </bpmn:exclusiveGateway>
    <bpmn:userTask id="Task_Risk" name="Risk Assessment" camunda:candidateGroups="risk-manager">
      <bpmn:incoming>Flow_gw1_approve</bpmn:incoming>
      <bpmn:outgoing>Flow_risk_gw</bpmn:outgoing>
    </bpmn:userTask>
    <bpmn:exclusiveGateway id="Gateway_2" name="Approved?">
      <bpmn:incoming>Flow_risk_gw</bpmn:incoming>
      <bpmn:outgoing>Flow_gw2_approve</bpmn:outgoing>
      <bpmn:outgoing>Flow_gw2_reject</bpmn:outgoing>
    </bpmn:exclusiveGateway>
    <bpmn:userTask id="Task_DeptHead" name="Department Head Approval" camunda:candidateGroups="manager">
      <bpmn:incoming>Flow_gw2_approve</bpmn:incoming>
      <bpmn:outgoing>Flow_dept_gw</bpmn:outgoing>
    </bpmn:userTask>
    <bpmn:exclusiveGateway id="Gateway_3" name="Approved?">
      <bpmn:incoming>Flow_dept_gw</bpmn:incoming>
      <bpmn:outgoing>Flow_gw3_approve</bpmn:outgoing>
      <bpmn:outgoing>Flow_gw3_reject</bpmn:outgoing>
    </bpmn:exclusiveGateway>
    <bpmn:userTask id="Task_Legal" name="Legal Review" camunda:candidateGroups="lawyer">
      <bpmn:incoming>Flow_gw3_approve</bpmn:incoming>
      <bpmn:outgoing>Flow_legal_gw</bpmn:outgoing>
    </bpmn:userTask>
    <bpmn:exclusiveGateway id="Gateway_4" name="Approved?">
      <bpmn:incoming>Flow_legal_gw</bpmn:incoming>
      <bpmn:outgoing>Flow_gw4_approve</bpmn:outgoing>
      <bpmn:outgoing>Flow_gw4_reject</bpmn:outgoing>
    </bpmn:exclusiveGateway>
    <bpmn:endEvent id="EndEvent_Completed" name="Completed">
      <bpmn:incoming>Flow_gw4_approve</bpmn:incoming>
    </bpmn:endEvent>
    <bpmn:endEvent id="EndEvent_Rejected_1" name="Rejected">
      <bpmn:incoming>Flow_gw1_reject</bpmn:incoming>
    </bpmn:endEvent>
    <bpmn:endEvent id="EndEvent_Rejected_2" name="Rejected">
      <bpmn:incoming>Flow_gw2_reject</bpmn:incoming>
    </bpmn:endEvent>
    <bpmn:endEvent id="EndEvent_Rejected_3" name="Rejected">
      <bpmn:incoming>Flow_gw3_reject</bpmn:incoming>
    </bpmn:endEvent>
    <bpmn:endEvent id="EndEvent_Rejected_4" name="Rejected">
      <bpmn:incoming>Flow_gw4_reject</bpmn:incoming>
    </bpmn:endEvent>
    <bpmn:sequenceFlow id="Flow_start" sourceRef="StartEvent_1" targetRef="Task_CreditManager" />
    <bpmn:sequenceFlow id="Flow_cm_gw" sourceRef="Task_CreditManager" targetRef="Gateway_1" />
    <bpmn:sequenceFlow id="Flow_gw1_approve" name="Approved" sourceRef="Gateway_1" targetRef="Task_Risk">
      <bpmn:conditionExpression xsi:type="bpmn:tFormalExpression">\${decision == 'approved'}</bpmn:conditionExpression>
    </bpmn:sequenceFlow>
    <bpmn:sequenceFlow id="Flow_gw1_reject" name="Rejected" sourceRef="Gateway_1" targetRef="EndEvent_Rejected_1">
      <bpmn:conditionExpression xsi:type="bpmn:tFormalExpression">\${decision == 'rejected'}</bpmn:conditionExpression>
    </bpmn:sequenceFlow>
    <bpmn:sequenceFlow id="Flow_risk_gw" sourceRef="Task_Risk" targetRef="Gateway_2" />
    <bpmn:sequenceFlow id="Flow_gw2_approve" name="Approved" sourceRef="Gateway_2" targetRef="Task_DeptHead">
      <bpmn:conditionExpression xsi:type="bpmn:tFormalExpression">\${decision == 'approved'}</bpmn:conditionExpression>
    </bpmn:sequenceFlow>
    <bpmn:sequenceFlow id="Flow_gw2_reject" name="Rejected" sourceRef="Gateway_2" targetRef="EndEvent_Rejected_2">
      <bpmn:conditionExpression xsi:type="bpmn:tFormalExpression">\${decision == 'rejected'}</bpmn:conditionExpression>
    </bpmn:sequenceFlow>
    <bpmn:sequenceFlow id="Flow_dept_gw" sourceRef="Task_DeptHead" targetRef="Gateway_3" />
    <bpmn:sequenceFlow id="Flow_gw3_approve" name="Approved" sourceRef="Gateway_3" targetRef="Task_Legal">
      <bpmn:conditionExpression xsi:type="bpmn:tFormalExpression">\${decision == 'approved'}</bpmn:conditionExpression>
    </bpmn:sequenceFlow>
    <bpmn:sequenceFlow id="Flow_gw3_reject" name="Rejected" sourceRef="Gateway_3" targetRef="EndEvent_Rejected_3">
      <bpmn:conditionExpression xsi:type="bpmn:tFormalExpression">\${decision == 'rejected'}</bpmn:conditionExpression>
    </bpmn:sequenceFlow>
    <bpmn:sequenceFlow id="Flow_legal_gw" sourceRef="Task_Legal" targetRef="Gateway_4" />
    <bpmn:sequenceFlow id="Flow_gw4_approve" name="Approved" sourceRef="Gateway_4" targetRef="EndEvent_Completed">
      <bpmn:conditionExpression xsi:type="bpmn:tFormalExpression">\${decision == 'approved'}</bpmn:conditionExpression>
    </bpmn:sequenceFlow>
    <bpmn:sequenceFlow id="Flow_gw4_reject" name="Rejected" sourceRef="Gateway_4" targetRef="EndEvent_Rejected_4">
      <bpmn:conditionExpression xsi:type="bpmn:tFormalExpression">\${decision == 'rejected'}</bpmn:conditionExpression>
    </bpmn:sequenceFlow>
  </bpmn:process>
  <bpmndi:BPMNDiagram id="BPMNDiagram_1">
    <bpmndi:BPMNPlane id="BPMNPlane_1" bpmnElement="Process_credit_approval">
      <bpmndi:BPMNShape id="StartEvent_1_di" bpmnElement="StartEvent_1">
        <dc:Bounds x="160" y="222" width="36" height="36" />
      </bpmndi:BPMNShape>
      <bpmndi:BPMNShape id="Task_CreditManager_di" bpmnElement="Task_CreditManager">
        <dc:Bounds x="250" y="200" width="100" height="80" />
      </bpmndi:BPMNShape>
      <bpmndi:BPMNShape id="Gateway_1_di" bpmnElement="Gateway_1" isMarkerVisible="true">
        <dc:Bounds x="400" y="215" width="50" height="50" />
      </bpmndi:BPMNShape>
      <bpmndi:BPMNShape id="Task_Risk_di" bpmnElement="Task_Risk">
        <dc:Bounds x="500" y="200" width="100" height="80" />
      </bpmndi:BPMNShape>
      <bpmndi:BPMNShape id="Gateway_2_di" bpmnElement="Gateway_2" isMarkerVisible="true">
        <dc:Bounds x="650" y="215" width="50" height="50" />
      </bpmndi:BPMNShape>
      <bpmndi:BPMNShape id="Task_DeptHead_di" bpmnElement="Task_DeptHead">
        <dc:Bounds x="750" y="200" width="100" height="80" />
      </bpmndi:BPMNShape>
      <bpmndi:BPMNShape id="Gateway_3_di" bpmnElement="Gateway_3" isMarkerVisible="true">
        <dc:Bounds x="900" y="215" width="50" height="50" />
      </bpmndi:BPMNShape>
      <bpmndi:BPMNShape id="Task_Legal_di" bpmnElement="Task_Legal">
        <dc:Bounds x="1000" y="200" width="100" height="80" />
      </bpmndi:BPMNShape>
      <bpmndi:BPMNShape id="Gateway_4_di" bpmnElement="Gateway_4" isMarkerVisible="true">
        <dc:Bounds x="1150" y="215" width="50" height="50" />
      </bpmndi:BPMNShape>
      <bpmndi:BPMNShape id="EndEvent_Completed_di" bpmnElement="EndEvent_Completed">
        <dc:Bounds x="1260" y="222" width="36" height="36" />
      </bpmndi:BPMNShape>
      <bpmndi:BPMNShape id="EndEvent_Rejected_1_di" bpmnElement="EndEvent_Rejected_1">
        <dc:Bounds x="407" y="362" width="36" height="36" />
      </bpmndi:BPMNShape>
      <bpmndi:BPMNShape id="EndEvent_Rejected_2_di" bpmnElement="EndEvent_Rejected_2">
        <dc:Bounds x="657" y="362" width="36" height="36" />
      </bpmndi:BPMNShape>
      <bpmndi:BPMNShape id="EndEvent_Rejected_3_di" bpmnElement="EndEvent_Rejected_3">
        <dc:Bounds x="907" y="362" width="36" height="36" />
      </bpmndi:BPMNShape>
      <bpmndi:BPMNShape id="EndEvent_Rejected_4_di" bpmnElement="EndEvent_Rejected_4">
        <dc:Bounds x="1157" y="362" width="36" height="36" />
      </bpmndi:BPMNShape>
      <bpmndi:BPMNEdge id="Flow_start_di" bpmnElement="Flow_start">
        <di:waypoint x="196" y="240" />
        <di:waypoint x="250" y="240" />
      </bpmndi:BPMNEdge>
      <bpmndi:BPMNEdge id="Flow_cm_gw_di" bpmnElement="Flow_cm_gw">
        <di:waypoint x="350" y="240" />
        <di:waypoint x="400" y="240" />
      </bpmndi:BPMNEdge>
      <bpmndi:BPMNEdge id="Flow_gw1_approve_di" bpmnElement="Flow_gw1_approve">
        <di:waypoint x="450" y="240" />
        <di:waypoint x="500" y="240" />
      </bpmndi:BPMNEdge>
      <bpmndi:BPMNEdge id="Flow_gw1_reject_di" bpmnElement="Flow_gw1_reject">
        <di:waypoint x="425" y="265" />
        <di:waypoint x="425" y="362" />
      </bpmndi:BPMNEdge>
      <bpmndi:BPMNEdge id="Flow_risk_gw_di" bpmnElement="Flow_risk_gw">
        <di:waypoint x="600" y="240" />
        <di:waypoint x="650" y="240" />
      </bpmndi:BPMNEdge>
      <bpmndi:BPMNEdge id="Flow_gw2_approve_di" bpmnElement="Flow_gw2_approve">
        <di:waypoint x="700" y="240" />
        <di:waypoint x="750" y="240" />
      </bpmndi:BPMNEdge>
      <bpmndi:BPMNEdge id="Flow_gw2_reject_di" bpmnElement="Flow_gw2_reject">
        <di:waypoint x="675" y="265" />
        <di:waypoint x="675" y="362" />
      </bpmndi:BPMNEdge>
      <bpmndi:BPMNEdge id="Flow_dept_gw_di" bpmnElement="Flow_dept_gw">
        <di:waypoint x="850" y="240" />
        <di:waypoint x="900" y="240" />
      </bpmndi:BPMNEdge>
      <bpmndi:BPMNEdge id="Flow_gw3_approve_di" bpmnElement="Flow_gw3_approve">
        <di:waypoint x="950" y="240" />
        <di:waypoint x="1000" y="240" />
      </bpmndi:BPMNEdge>
      <bpmndi:BPMNEdge id="Flow_gw3_reject_di" bpmnElement="Flow_gw3_reject">
        <di:waypoint x="925" y="265" />
        <di:waypoint x="925" y="362" />
      </bpmndi:BPMNEdge>
      <bpmndi:BPMNEdge id="Flow_legal_gw_di" bpmnElement="Flow_legal_gw">
        <di:waypoint x="1100" y="240" />
        <di:waypoint x="1150" y="240" />
      </bpmndi:BPMNEdge>
      <bpmndi:BPMNEdge id="Flow_gw4_approve_di" bpmnElement="Flow_gw4_approve">
        <di:waypoint x="1200" y="240" />
        <di:waypoint x="1260" y="240" />
      </bpmndi:BPMNEdge>
      <bpmndi:BPMNEdge id="Flow_gw4_reject_di" bpmnElement="Flow_gw4_reject">
        <di:waypoint x="1175" y="265" />
        <di:waypoint x="1175" y="362" />
      </bpmndi:BPMNEdge>
    </bpmndi:BPMNPlane>
  </bpmndi:BPMNDiagram>
</bpmn:definitions>`;
